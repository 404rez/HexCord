// SPDX-License-Identifier: GPL-3.0
package installer

import (
	"bytes"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"syscall"
)

const stereoVersion = "app-1.0.9275"

func (di *DiscordInstall) HasStereoVoice() bool {
	local := os.Getenv("LOCALAPPDATA")
	expected := filepath.Join(local, "Discord", stereoVersion, "resources")
	if !filepath.IsAbs(local) || !strings.EqualFold(filepath.Clean(di.resourcesPath), expected) {
		return false
	}
	entries, err := bundle.ReadDir("prismdist/voice")
	return err == nil && len(entries) == 11
}

func voiceDir(dir string) error {
	if err := plainDir(dir); err != nil {
		return err
	}
	ptr, err := syscall.UTF16PtrFromString(dir)
	if err != nil {
		return err
	}
	attrs, err := syscall.GetFileAttributes(ptr)
	if err != nil {
		return err
	}
	if attrs&syscall.FILE_ATTRIBUTE_REPARSE_POINT != 0 {
		return fmt.Errorf("voice path redirected: %s", dir)
	}
	return nil
}

func sameVoice(dir string) bool {
	files, err := bundle.ReadDir("prismdist/voice")
	if err != nil || len(files) != 11 {
		return false
	}
	actual, err := os.ReadDir(dir)
	if err != nil || len(actual) != len(files) {
		return false
	}
	for _, f := range files {
		name := filepath.Join(dir, f.Name())
		info, err := os.Lstat(name)
		if err != nil || !info.Mode().IsRegular() {
			return false
		}
		want, err := bundle.ReadFile("prismdist/voice/" + f.Name())
		if err != nil || info.Size() != int64(len(want)) {
			return false
		}
		got, err := os.ReadFile(name)
		if err != nil || !bytes.Equal(got, want) {
			return false
		}
	}
	return true
}

func stageVoice(dir string) error {
	files, err := bundle.ReadDir("prismdist/voice")
	if err != nil {
		return err
	}
	for _, f := range files {
		data, err := bundle.ReadFile("prismdist/voice/" + f.Name())
		if err != nil {
			return err
		}
		if err = os.WriteFile(filepath.Join(dir, f.Name()), data, 0644); err != nil {
			return err
		}
	}
	if !sameVoice(dir) {
		return errors.New("staged x2 files failed verification")
	}
	return nil
}

func (di *DiscordInstall) UninstallBundle() error {
	if di.HasStereoVoice() {
		preparePatch(di)
	}
	return di.withVoice(true, di.Unpatch)
}

// Rename directories on the same volume. The first pre-install copy survives repairs.
// A repair preserves any additional user files in its own recovery directory.
func (di *DiscordInstall) withVoice(restore bool, apply func() error) (result error) {
	if !di.HasStereoVoice() {
		return apply()
	}
	app := filepath.Dir(di.resourcesPath)
	modules := filepath.Join(app, "modules")
	parent := filepath.Join(modules, "discord_voice-1")
	live := filepath.Join(parent, "discord_voice")
	original := filepath.Join(app, "HexCord-original-voice")
	for _, dir := range []string{filepath.Dir(app), app, modules, parent, live} {
		if err := voiceDir(dir); err != nil {
			return fmt.Errorf("check voice directory: %w", err)
		}
	}
	err := voiceDir(original)
	backed := err == nil
	if !backed && !os.IsNotExist(err) {
		return err
	}
	if restore && !backed {
		return apply()
	}
	matches := sameVoice(live)
	if !restore && matches {
		return apply()
	}
	if restore && !matches {
		return fmt.Errorf("voice files changed since installation; original preserved at %s", original)
	}
	work, err := os.MkdirTemp(app, "HexCord-voice-recovery-")
	if err != nil {
		return err
	}
	incoming := original
	previous := filepath.Join(work, "previous")
	if !restore {
		incoming = filepath.Join(work, "staged")
		if !backed {
			previous = original
		}
	}
	// Only remove the empty workspace or files written by this installation.
	defer func() {
		if !restore {
			if err := os.RemoveAll(incoming); err != nil {
				result = errors.Join(result, err)
			}
		}
		if _, err := os.Lstat(filepath.Join(work, "previous")); os.IsNotExist(err) {
			result = errors.Join(result, os.Remove(work))
		}
	}()
	if !restore {
		if err = os.Mkdir(incoming, 0700); err != nil {
			return err
		}
		if err = stageVoice(incoming); err != nil {
			return fmt.Errorf("stage x2: %w", err)
		}
	}
	if err = os.Rename(live, previous); err != nil {
		return fmt.Errorf("back up voice (close Discord): %w", err)
	}
	if err = os.Rename(incoming, live); err != nil {
		return errors.Join(fmt.Errorf("activate voice: %w", err), os.Rename(previous, live))
	}
	if err = apply(); err != nil {
		if undo := os.Rename(live, incoming); undo != nil {
			return errors.Join(err, fmt.Errorf("voice rollback failed, backup at %s: %w", previous, undo))
		}
		return errors.Join(err, os.Rename(previous, live))
	}
	if restore {
		return os.RemoveAll(previous)
	}
	return nil
}
