# Build HexCord from source

Use a dedicated empty sibling directory for the upstream checkout. Use Python 3.11+, Node 26 and pnpm 12.29.0. Run these commands from this repository in PowerShell.

```powershell
git clone https://github.com/Vendicated/Vencord.git ../hexcord-host
git -C ../hexcord-host checkout --detach 39263b01c71bc93d0c31dab5df4d28dfc99f29aa
python scripts/stage.py ../hexcord-host
Push-Location ../hexcord-host
pnpm install --frozen-lockfile --ignore-scripts
pnpm build --disable-updater
pnpm buildWeb --disable-updater
pnpm test:ts
Pop-Location
python -m unittest discover -s tests -p test_inventory.py
node tests/test.mjs ../hexcord-host
# Family tests include browser fixtures requiring Python Playwright and Chromium
foreach ($suite in Get-ChildItem tests/*.test.mjs) {
    node $suite.FullName ../hexcord-host
    if ($LASTEXITCODE) { throw $suite.Name }
}
```

Staging updates the extension manifests, desktop data directory, settings UI, default update preference and src/userplugins. The desktop preload also handles a one-way request to release renderer cache for RamOptimizer. It refuses to overwrite an existing plugin folder. The outputs in the upstream dist directory include desktop modules, a Chromium unpacked extension and a Firefox development archive.

To package the desktop modules on Windows with Go 1.27.5 on PATH, run the following from the project directory. The packager verifies the installer archive's SHA-256 and runs temporary fixture tests before building the GUI. No installed Discord client is needed to build or test.

```powershell
Invoke-WebRequest https://codeload.github.com/Vencord/Installer/zip/refs/tags/v1.6.1 -OutFile ../installer-source.zip
python windows/package.py ../installer-source.zip ../hexcord-host/dist ../HexCordInstaller-2.2.0.exe
```

For an optional offline smoke test, install Python Playwright and its Chromium browser, then run `python tests/smoke.py ../hexcord-host`. The test uses a disposable browser profile. It checks extension registration, studio controls, catalog filtering and mobile layout. The plugin tests stub host APIs. For the panel fixture, create an empty sibling directory named hexcord-qa and install React and React DOM 19.2.3 inside it. Then run `node tests/preview.mjs ../hexcord-host ../hexcord-qa` and `python tests/test_panel.py ../hexcord-qa` from this repository. Open the generated hexcord-qa/index.html to try the sample switches. These checks do not establish live Discord compatibility.


## Browser fixtures

From the repository root, with the React fixture dependencies above installed, run the following in PowerShell.

```powershell
node tests/preview.mjs ../hexcord-host ../hexcord-qa
node tests/preview_larp.mjs ../hexcord-host ../hexcord-qa
python tests/test_panel.py ../hexcord-qa
python tests/test_grid22.py ../hexcord-qa
python tests/test_larp.py ../hexcord-qa
```
