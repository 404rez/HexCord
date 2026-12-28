# HexCord 1.8 build record

The local staging directory is cord-review/hex18c. Pinned upstream 39263b01c71bc93d0c31dab5df4d28dfc99f29aa used the cached dependencies from hex07c. [Host fingerprints](overlay/host.json) and [plugin provenance](overlay/ports.json) track the source inputs. No process offsets or native structure layouts are used.

HexCordInstaller-1.8.exe is an unsigned AMD64 Windows GUI executable, 20,385,280 bytes, PE TimeDateStamp 0. SHA-256 is 36a8b186f48c3f1952f51bc0e3ac8f4c4fb5396c69707328af8ea7853000c327. The bundled patcher, preload, renderer JS and CSS and both legal notice files were compared byte-for-byte against dist. The desktop renderer SHA-256 is acaa62aa9ffe529056aa81f629c31354342ad4e63e278f79a5fa0fe54803309e.

From PrismDock, `../cord-review/restage08.ps1 hex18c` extracted the cached source into a fresh sibling directory, linked dependencies and ran `python stage.py ../cord-review/hex18c`. The [public build instructions](README.md) cover staging without this local helper. The local build used these PowerShell commands inside the staged directory.

~~~powershell
$env:VENCORD_HASH="39263b0"
$env:VENCORD_REMOTE="404rez/PrismDock"
node node_modules/typescript/bin/tsc --noEmit
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/build.mjs --disable-updater
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/buildWeb.mjs --disable-updater
Set-Location ../../PrismDock
$env:PATH="$(Resolve-Path ../cord-review/installer-review/go/bin);$env:PATH"
python windows/package.py ../cord-review/installer-review/source.zip ../cord-review/hex18c/dist ../HexCordInstaller-1.8.exe
~~~

TypeScript, both builds, the nine inventory tests, registration and command tests, 49 family suites, Playwright panel, community and smoke checks, and Go installer fixtures passed. [README](README.md) lists test commands. Live Discord Canary and manual repair remain pending. The 1.7 installer and previous staging directory were retained.

The isolated Chromium preview installed all 82 packages from GitHub in one batch. The network failure and checksum tests used intercepted responses from the same pinned URLs. The preview checks validate the local UI, storage, menu fixture, text highlights and CSS lifecycle. Live Discord selectors, compatibility with other themes and external service availability remain unverified.

~~~powershell
python -m unittest -v test_inventory
node test.mjs ../cord-review/hex18c
node preview.mjs ../cord-review/hex18c ../cord-review/qa
python test_panel.py ../cord-review/qa
python test_community.py ../cord-review/qa
python smoke.py ../cord-review/hex18c
foreach ($suite in Get-ChildItem *.test.mjs) {
    node $suite.FullName ../cord-review/hex18c
    if ($LASTEXITCODE) { throw $suite.Name }
}
~~~

The 12 enabled text tools built 500 sets of 23 menu items in 4.9 ms in the final isolated Chromium run. This measures callback construction only. It excludes Discord rendering, layout and scrolling. The inline preview test requested a targeted refresh and checked dismissal on disable.
