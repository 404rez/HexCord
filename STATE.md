# HexCord 1.9 build record

The local staging directory is cord-review/hex19b. Pinned upstream 39263b01c71bc93d0c31dab5df4d28dfc99f29aa used the cached dependencies from hex07c. [Host fingerprints](overlay/host.json) and [plugin provenance](overlay/ports.json) track the source inputs. No process offsets or native structure layouts are used.

HexCordInstaller-1.9.exe is an unsigned AMD64 Windows GUI executable, 20,417,024 bytes, PE TimeDateStamp 0. SHA-256 is b6752cf397ea6e67a2f3841b56890750319fdde77bd787d46844d6ea0e5a3e82. The bundled patcher, preload, renderer JS and CSS and both legal notice files were compared byte-for-byte against dist. The desktop renderer SHA-256 is be983a066474bb19b8f0aaf3fb127b749477133406b206f4e06ab6a8b861dd10.

From PrismDock, `../cord-review/restage08.ps1 hex19b` extracted the cached source into a fresh sibling directory, linked dependencies and ran `python stage.py ../cord-review/hex19b`. The [public build instructions](README.md) cover staging without this local helper. The local build used these PowerShell commands inside the staged directory.

~~~powershell
$env:VENCORD_HASH="39263b0"
$env:VENCORD_REMOTE="404rez/PrismDock"
node node_modules/typescript/bin/tsc --noEmit
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/build.mjs --disable-updater
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/buildWeb.mjs --disable-updater
Set-Location ../../PrismDock
$env:PATH="$(Resolve-Path ../cord-review/installer-review/go/bin);$env:PATH"
python windows/package.py ../cord-review/installer-review/source.zip ../cord-review/hex19b/dist ../HexCordInstaller-1.9.exe
~~~

TypeScript, both builds, the nine inventory tests, registration and command tests, 52 family suites, Playwright panel, community and smoke checks, and Go installer fixtures passed. [README](README.md) lists test commands. Live Discord Canary and manual repair remain pending. The 1.8 installer and previous staging directory were retained.

The isolated Chromium preview installed all 113 packages from GitHub in one batch. The network failure and checksum tests used intercepted responses from the same pinned URLs. The preview checks validate the local UI, storage, menu fixture, text highlights and CSS lifecycle. Live Discord selectors, compatibility with other themes and external service availability remain unverified.

~~~powershell
python -m unittest -v test_inventory
node test.mjs ../cord-review/hex19b
node preview.mjs ../cord-review/hex19b ../cord-review/qa
python test_panel.py ../cord-review/qa
python test_community.py ../cord-review/qa
python smoke.py ../cord-review/hex19b
foreach ($suite in Get-ChildItem *.test.mjs) {
    node $suite.FullName ../cord-review/hex19b
    if ($LASTEXITCODE) { throw $suite.Name }
}
~~~
