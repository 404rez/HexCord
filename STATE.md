# HexCord 1.4 build record

The local staging directory is cord-review/hex14d. Pinned upstream 39263b01c71bc93d0c31dab5df4d28dfc99f29aa used the cached dependencies from hex07c. [Host fingerprints](overlay/host.json) and [plugin provenance](overlay/ports.json) track the source inputs. No process offsets or native structure layouts are used.

HexCordInstaller-1.4.exe is an unsigned AMD64 Windows GUI executable, 20,033,536 bytes, PE TimeDateStamp 0. SHA-256 is 0bed7db2ca0b2541d9e11632b10341ef89b4644bb686ea051b64faf7ae89311a. The bundled patcher, preload, renderer JS and CSS and both legal notice files were compared byte-for-byte against dist. The desktop renderer SHA-256 is 172b76c5868d2b2955606f9913de3144604e7e6518dc071a95d53ccae9f36422.

From PrismDock, `../cord-review/restage08.ps1 hex14d` extracted the cached source into a fresh sibling directory, linked dependencies and ran `python stage.py ../cord-review/hex14d`. The [public build instructions](README.md) cover staging without this local helper. The local build used these PowerShell commands inside the staged directory.

~~~powershell
$env:VENCORD_HASH="39263b0"
$env:VENCORD_REMOTE="404rez/PrismDock"
node node_modules/typescript/bin/tsc --noEmit
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/build.mjs --disable-updater
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/buildWeb.mjs --disable-updater
Set-Location ../../PrismDock
$env:PATH="$(Resolve-Path ../cord-review/installer-review/go/bin);$env:PATH"
python windows/package.py ../cord-review/installer-review/source.zip ../cord-review/hex14d/dist ../HexCordInstaller-1.4.exe
~~~

TypeScript, both builds, the eight inventory tests, registration and command tests, 37 family suites, Playwright panel and smoke checks, and Go installer fixtures passed. [README](README.md) lists test commands. Live Discord Canary and manual repair remain pending. The 1.3 installer and previous staging directory were retained.
