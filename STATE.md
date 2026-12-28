# HexCord 1.7 build record

The local staging directory is cord-review/hex17b. Pinned upstream 39263b01c71bc93d0c31dab5df4d28dfc99f29aa used the cached dependencies from hex07c. [Host fingerprints](overlay/host.json) and [plugin provenance](overlay/ports.json) track the source inputs. No process offsets or native structure layouts are used.

HexCordInstaller-1.7.exe is an unsigned AMD64 Windows GUI executable, 20,358,144 bytes, PE TimeDateStamp 0. SHA-256 is ff065cf4ae306ce58474744d6422b001695c672332351cfbff0f06d65501892c. The bundled patcher, preload, renderer JS and CSS and both legal notice files were compared byte-for-byte against dist. The desktop renderer SHA-256 is 095df26ea802933201104830f09ebff9abdb556d21e3acd8414cd1e9d809936a.

From PrismDock, `../cord-review/restage08.ps1 hex17b` extracted the cached source into a fresh sibling directory, linked dependencies and ran `python stage.py ../cord-review/hex17b`. The [public build instructions](README.md) cover staging without this local helper. The local build used these PowerShell commands inside the staged directory.

~~~powershell
$env:VENCORD_HASH="39263b0"
$env:VENCORD_REMOTE="404rez/PrismDock"
node node_modules/typescript/bin/tsc --noEmit
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/build.mjs --disable-updater
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/buildWeb.mjs --disable-updater
Set-Location ../../PrismDock
$env:PATH="$(Resolve-Path ../cord-review/installer-review/go/bin);$env:PATH"
python windows/package.py ../cord-review/installer-review/source.zip ../cord-review/hex17b/dist ../HexCordInstaller-1.7.exe
~~~

TypeScript, both builds, the nine inventory tests, registration and command tests, 46 family suites, Playwright panel, community and smoke checks, and Go installer fixtures passed. [README](README.md) lists test commands. Live Discord Canary and manual repair remain pending. The 1.6 installer and previous staging directory were retained.

The isolated Chromium preview installed all 60 packages from GitHub in one batch. The network failure and checksum tests used intercepted responses from the same pinned URLs. The preview checks validate the local UI, storage, menu fixture, text highlights and CSS lifecycle. Live Discord selectors, compatibility with other themes and external service availability remain unverified.

~~~powershell
python -m unittest -v test_inventory
node test.mjs ../cord-review/hex17b
node preview.mjs ../cord-review/hex17b ../cord-review/qa
python test_panel.py ../cord-review/qa
python test_community.py ../cord-review/qa
python smoke.py ../cord-review/hex17b
foreach ($suite in Get-ChildItem *.test.mjs) {
    node $suite.FullName ../cord-review/hex17b
    if ($LASTEXITCODE) { throw $suite.Name }
}
~~~
