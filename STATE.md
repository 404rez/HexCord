# HexCord 1.5 build record

The local staging directory is cord-review/hex15b. Pinned upstream 39263b01c71bc93d0c31dab5df4d28dfc99f29aa used the cached dependencies from hex07c. [Host fingerprints](overlay/host.json) and [plugin provenance](overlay/ports.json) track the source inputs. No process offsets or native structure layouts are used.

HexCordInstaller-1.5.exe is an unsigned AMD64 Windows GUI executable, 20,104,192 bytes, PE TimeDateStamp 0. SHA-256 is 492cc8b01de8822775bb1a022a85db58b925163a0e91f9651bd577ceec91bd60. The bundled patcher, preload, renderer JS and CSS and both legal notice files were compared byte-for-byte against dist. The desktop renderer SHA-256 is 99f03b25020c6920f468e976f6e20028e0c46030b765f7315bda02a880ae7b9d.

From PrismDock, `../cord-review/restage08.ps1 hex15b` extracted the cached source into a fresh sibling directory, linked dependencies and ran `python stage.py ../cord-review/hex15b`. The [public build instructions](README.md) cover staging without this local helper. The local build used these PowerShell commands inside the staged directory.

~~~powershell
$env:VENCORD_HASH="39263b0"
$env:VENCORD_REMOTE="404rez/PrismDock"
node node_modules/typescript/bin/tsc --noEmit
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/build.mjs --disable-updater
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/buildWeb.mjs --disable-updater
Set-Location ../../PrismDock
$env:PATH="$(Resolve-Path ../cord-review/installer-review/go/bin);$env:PATH"
python windows/package.py ../cord-review/installer-review/source.zip ../cord-review/hex15b/dist ../HexCordInstaller-1.5.exe
~~~

TypeScript, both builds, the eight inventory tests, registration and command tests, 41 family suites, Playwright panel and smoke checks, and Go installer fixtures passed. [README](README.md) lists test commands. Live Discord Canary and manual repair remain pending. The 1.4 installer and previous staging directory were retained.
