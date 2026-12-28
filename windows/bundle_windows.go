// SPDX-License-Identifier: GPL-3.0
package installer

import (
	"bytes"
	"embed"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
)

//go:embed prismdist/*
var bundle embed.FS

func init() {
	dir, err := os.UserConfigDir()
	if err != nil {
		FilesDirErr = err
		return
	}
	baseDir = filepath.Join(dir, "HexCord")
	filesDir = filepath.Join(baseDir, "dist")
	patcher = filepath.Join(filesDir, "patcher.js")
}

func (di *DiscordInstall) Conflict() bool {
	if di.IsOpenAsar() {
		return true
	}
	for _, name := range []string{"app", "app.asar.tmp"} {
		if _, err := os.Lstat(filepath.Join(di.resourcesPath, name)); !os.IsNotExist(err) {
			return true
		}
	}
	f, err := os.Open(filepath.Join(di.resourcesPath, "app.asar"))
	if err != nil {
		return true
	}
	defer f.Close()
	_, err = os.Lstat(filepath.Join(di.resourcesPath, "_app.asar"))
	if !di.IsPatched {
		return !os.IsNotExist(err)
	}
	if err != nil {
		return true
	}
	data, err := io.ReadAll(io.LimitReader(f, 65536))
	return err != nil || (!bytes.Contains(data, []byte(loaderScript(patcher))) && !legacyLoader(data))
}

func plainDir(dir string) error {
	info, err := os.Lstat(dir)
	if err != nil {
		return err
	}
	if !info.IsDir() || info.Mode()&os.ModeSymlink != 0 {
		return fmt.Errorf("unexpected directory type at %s", dir)
	}
	return nil
}

// Match content rather than trusting a previous install at the same path.
func BundleMatches() bool {
	for _, name := range requiredBuilds {
		want, err := bundle.ReadFile("prismdist/" + name)
		if err != nil {
			return false
		}
		have, err := os.ReadFile(filepath.Join(filesDir, name))
		if err != nil || !bytes.Equal(have, want) {
			return false
		}
	}
	return true
}

// Publish a complete bundle and leave user settings outside the swap.
func StageBundle() error {
	if FilesDirErr != nil {
		return FilesDirErr
	}
	if err := migrateSettings(); err != nil {
		return err
	}
	if err := os.MkdirAll(baseDir, 0755); err != nil {
		return err
	}
	if err := plainDir(baseDir); err != nil {
		return err
	}
	tmp, err := os.MkdirTemp(baseDir, "stage-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(tmp)
	entries, err := bundle.ReadDir("prismdist")
	if err != nil {
		return err
	}
	for _, e := range entries {
		if e.Name() == "voice" && e.IsDir() {
			continue // The version-specific voice payload never belongs in dist.
		}
		data, err := bundle.ReadFile("prismdist/" + e.Name())
		if err != nil || len(data) == 0 {
			return fmt.Errorf("invalid embedded file %s", e.Name())
		}
		if err := os.WriteFile(filepath.Join(tmp, e.Name()), data, 0644); err != nil {
			return err
		}
	}
	if err := plainDir(filesDir); os.IsNotExist(err) {
		return os.Rename(tmp, filesDir)
	} else if err != nil {
		return err
	}
	marker, err := os.ReadFile(filepath.Join(filesDir, "owner.txt"))
	if err != nil || string(marker) != "HexCord" {
		return errors.New("unrecognized dist folder, move it aside before proceeding")
	}
	backup := filepath.Join(baseDir, "dist.previous")
	if _, err := os.Lstat(backup); !os.IsNotExist(err) {
		return fmt.Errorf("inspect the existing backup at %s first", backup)
	}
	if err := os.Rename(filesDir, backup); err != nil {
		return err
	}
	if err := os.Rename(tmp, filesDir); err != nil {
		return errors.Join(err, os.Rename(backup, filesDir))
	}
	// Only remove files we shipped. Preserve unexpected files for manual review.
	for _, e := range entries {
		if e.Name() == "voice" && e.IsDir() {
			continue
		}
		if err := os.Remove(filepath.Join(backup, e.Name())); err != nil && !os.IsNotExist(err) {
			return err
		}
	}
	return os.Remove(backup)
}
