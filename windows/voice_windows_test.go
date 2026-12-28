// SPDX-License-Identifier: GPL-3.0
package installer

import (
	"errors"
	"os"
	"path/filepath"
	"testing"
)

func TestStereoVoice(t *testing.T) {
	if _, err := bundle.ReadDir("prismdist/voice"); err != nil {
		t.Skip("standard build")
	}
	root := t.TempDir()
	t.Setenv("LOCALAPPDATA", root)
	must := func(err error) {
		t.Helper()
		if err != nil {
			t.Fatal(err)
		}
	}
	app := filepath.Join(root, "Discord", stereoVersion)
	live := filepath.Join(app, "modules", "discord_voice-1", "discord_voice")
	orig := filepath.Join(app, "HexCord-original-voice")
	must(os.MkdirAll(live, 0755))
	must(os.MkdirAll(filepath.Join(app, "resources"), 0755))
	must(os.WriteFile(filepath.Join(live, "original.txt"), []byte("stock"), 0644))
	d := &DiscordInstall{resourcesPath: filepath.Join(app, "resources")}
	for _, path := range []string{filepath.Join(root, "DiscordCanary", stereoVersion), filepath.Join(root, "Discord", "app-1.0.9276")} {
		other := &DiscordInstall{resourcesPath: filepath.Join(path, "resources")}
		if other.HasStereoVoice() {
			t.Fatal("wrong target")
		}
	}
	checkOriginal := func(dir string) {
		data, err := os.ReadFile(filepath.Join(dir, "original.txt"))
		must(err)
		if string(data) != "stock" {
			t.Fatal("lost original")
		}
	}
	success := func() error { return nil }
	failure := errors.New("injected failure")
	fail := func() error { return failure }
	if !errors.Is(d.withVoice(false, fail), failure) {
		t.Fatal("missing error")
	}
	checkOriginal(live)
	must(d.withVoice(false, success))
	if !sameVoice(live) {
		t.Fatal("install mismatch")
	}
	checkOriginal(orig)
	must(d.withVoice(false, success))
	must(os.WriteFile(filepath.Join(live, "extra"), []byte("save"), 0644))
	if d.withVoice(true, success) == nil {
		t.Fatal("overwrote modified installation")
	}
	must(d.withVoice(false, success))
	if !sameVoice(live) {
		t.Fatal("repair mismatch")
	}
	checkOriginal(orig)
	if !errors.Is(d.withVoice(true, fail), failure) || !sameVoice(live) {
		t.Fatal("restore rollback failed")
	}
	must(d.withVoice(true, success))
	checkOriginal(live)
	must(d.withVoice(true, success))
	must(os.Rename(live, orig))
	if err := d.withVoice(false, success); err == nil {
		t.Fatal("missing module accepted")
	}
	checkOriginal(orig)
}
