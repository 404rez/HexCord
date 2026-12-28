// SPDX-License-Identifier: GPL-3.0
package installer

import (
	"os"
	"path/filepath"
	"testing"
)

func TestHexCordMigration(t *testing.T) {
	root := t.TempDir()
	t.Setenv("LOCALAPPDATA", root)
	b, f, p := baseDir, filesDir, patcher
	defer func() { baseDir, filesDir, patcher = b, f, p }()
	baseDir = filepath.Join(root, "HexCord")
	filesDir = filepath.Join(baseDir, "dist")
	patcher = filepath.Join(filesDir, "patcher.js")
	must := func(err error) {
		t.Helper()
		if err != nil {
			t.Fatal(err)
		}
	}
	write := func(file, data string) {
		must(os.MkdirAll(filepath.Dir(file), 0755))
		must(os.WriteFile(file, []byte(data), 0644))
	}
	write(filepath.Join(previousDir(), "dist", "owner.txt"), previousName)
	write(filepath.Join(previousDir(), "settings", "settings.json"), "saved")
	write(filepath.Join(previousDir(), "themes", "a.css"), "theme")
	res := filepath.Join(root, "DiscordCanary", "app-1.0.1445", "resources")
	write(filepath.Join(res, "_app.asar"), "stock")
	loader := filepath.Join(res, "app.asar")
	must(writeAppAsar(loader, filepath.Join(previousDir(), "dist", "patcher.js")))
	d := DiscordInstall{resourcesPath: res, IsPatched: true}
	if d.Conflict() {
		t.Fatal("previous loader rejected")
	}
	must(StageBundle())
	must(archivePreviousInstall())
	must(plainDir(previousDir()))
	check := func(file, expected string) {
		v, err := os.ReadFile(filepath.Join(baseDir, file))
		must(err)
		if string(v) != expected {
			t.Fatal(file)
		}
	}
	check("settings/settings.json", "saved")
	check("themes/a.css", "theme")
	check("dist/owner.txt", "HexCord")
	write(filepath.Join(baseDir, "settings", "settings.json"), "newer")
	must(StageBundle())
	check("settings/settings.json", "newer")
	must(os.Remove(loader))
	must(writeAppAsar(loader, patcher))
	must(archivePreviousInstall())
	check("previous-install/settings/settings.json", "saved")
	if _, err := os.Stat(previousDir()); !os.IsNotExist(err) {
		t.Fatal("previous folder still present")
	}
}
