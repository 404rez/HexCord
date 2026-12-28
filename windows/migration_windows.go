// SPDX-License-Identifier: GPL-3.0
package installer

import (
	"bytes"
	"errors"
	"os"
	"path/filepath"
)

const previousName = "PrismDock"

func previousDir() string { return filepath.Join(filepath.Dir(baseDir), previousName) }
func legacyLoader(data []byte) bool {
	return bytes.Contains(data, []byte(loaderScript(filepath.Join(previousDir(), "dist", "patcher.js"))))
}

func ownedPrevious() (bool, error) {
	old := previousDir()
	if err := plainDir(old); os.IsNotExist(err) {
		return false, nil
	} else if err != nil {
		return false, err
	}
	if err := plainDir(filepath.Join(old, "dist")); err != nil {
		return false, err
	}
	owner, err := os.ReadFile(filepath.Join(old, "dist", "owner.txt"))
	if err != nil {
		return false, err
	}
	if string(owner) != previousName {
		return false, errors.New("unrecognized previous installation; files left untouched")
	}
	return true, nil
}

// Publish a fully copied data tree before replacing any client loader.
func migrateSettings() error {
	if err := plainDir(baseDir); !os.IsNotExist(err) {
		return err
	}
	ok, err := ownedPrevious()
	if !ok {
		return err
	}
	tmp, err := os.MkdirTemp(filepath.Dir(baseDir), "HexCord-upgrade-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(tmp)
	for _, name := range []string{"settings", "themes"} {
		src := filepath.Join(previousDir(), name)
		if err := plainDir(src); os.IsNotExist(err) {
			continue
		} else if err != nil {
			return err
		}
		if err := os.CopyFS(filepath.Join(tmp, name), os.DirFS(src)); err != nil {
			return err
		}
	}
	if err := os.WriteFile(filepath.Join(tmp, ".upgrade-pending"), []byte("HexCord"), 0600); err != nil {
		return err
	}
	return os.Rename(tmp, baseDir)
}

func archivePreviousInstall() error {
	pending := filepath.Join(baseDir, ".upgrade-pending")
	if _, err := os.Lstat(pending); os.IsNotExist(err) {
		return nil
	} else if err != nil {
		return err
	}
	for _, client := range FindDiscords() {
		if !client.IsPatched {
			continue
		}
		file := filepath.Join(client.resourcesPath, "app.asar")
		info, err := os.Stat(file)
		if err != nil || info.Size() > 65536 {
			return nil
		}
		data, err := os.ReadFile(file)
		if err != nil || legacyLoader(data) {
			return nil
		}
	}
	ok, err := ownedPrevious()
	if err != nil {
		return err
	}
	if ok {
		if err := os.Rename(previousDir(), filepath.Join(baseDir, "previous-install")); err != nil {
			return err
		}
	}
	return os.Remove(pending)
}
