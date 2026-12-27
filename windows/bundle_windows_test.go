// SPDX-License-Identifier: GPL-3.0
package installer

import (
	"os"
	"path/filepath"
	"testing"
)

func TestPrismDock(t *testing.T) {
	must := func(err error) {
		t.Helper()
		if err != nil {
			t.Fatal(err)
		}
	}
	root := t.TempDir()
	t.Setenv("LOCALAPPDATA", root)
	t.Setenv("APPDATA", root)
	baseDir = filepath.Join(root, "PrismDock")
	filesDir = filepath.Join(baseDir, "dist")
	patcher = filepath.Join(filesDir, "patcher.js")
	must(<-InitGithubDownloader())
	if !IsDevInstall {
		t.Fatal("remote downloader enabled")
	}
	must(StageBundle())
	if !BundleMatches() {
		t.Fatal("fresh install failed verification")
	}
	must(os.WriteFile(patcher, []byte("previous version"), 0644))
	if BundleMatches() {
		t.Fatal("incorrect version accepted")
	}
	must(os.Remove(patcher))
	must(StageBundle())
	if !BuildsComplete() {
		t.Fatal("repair failed")
	}
	for _, name := range []string{"Discord", "DiscordCanary"} {
		res := filepath.Join(root, name, "app-1.0.123", "resources")
		must(os.MkdirAll(res, 0755))
		must(os.WriteFile(filepath.Join(res, "app.asar"), []byte("original"), 0644))
	}
	clients := FindDiscords()
	if len(clients) != 2 {
		t.Fatal("expected two test clients")
	}
	for _, d := range clients {
		if d.Conflict() {
			t.Fatal("false conflict")
		}
		must(patchAppAsar(d.resourcesPath))
		d.IsPatched = true
		if d.Conflict() || d.InstallIssue() != "" {
			t.Fatal("failed to recognize our installation", d.InstallIssue())
		}
		must(unpatchAppAsar(d.resourcesPath))
		data, err := os.ReadFile(filepath.Join(d.resourcesPath, "app.asar"))
		must(err)
		if string(data) != "original" {
			t.Fatal("original not restored")
		}
		must(os.WriteFile(filepath.Join(d.resourcesPath, "_app.asar"), []byte("other mod"), 0644))
		if !d.Conflict() {
			t.Fatal("foreign mod not blocked")
		}
	}
	must(os.Remove(filepath.Join(filesDir, "owner.txt")))
	if StageBundle() == nil {
		t.Fatal("unmarked directory not protected")
	}
}
