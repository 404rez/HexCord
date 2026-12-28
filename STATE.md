# HexCord 0.9 build record

The local staging directory is cord-review/hex09e. Pinned upstream 39263b01c71bc93d0c31dab5df4d28dfc99f29aa used the cached dependencies from hex07c. [Host fingerprints](overlay/host.json) and [plugin provenance](overlay/ports.json) track the source inputs. No process offsets or native structure layouts are used.

HexCordInstaller-0.9.exe is an unsigned AMD64 Windows GUI executable, 19,058,176 bytes, PE TimeDateStamp 0. SHA-256 is db23655a7b1f112b4c82cdd8ca3392898bcb82000328d6e3367aa5266f4f873e. The bundled patcher, preload, renderer JS and CSS and both legal notice files were compared byte-for-byte against dist. The desktop renderer SHA-256 is 0be3941b8e4c6f7e180d34540758ae74957d919ae7c869f73badf0ebb7202c00.

From the staged directory in PowerShell, the local build used these commands.

~~~powershell
$env:VENCORD_HASH="39263b0"
$env:VENCORD_REMOTE="404rez/PrismDock"
node node_modules/typescript/bin/tsc --noEmit
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/build.mjs --disable-updater
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/buildWeb.mjs --disable-updater
Set-Location ../../PrismDock
$env:PATH="$(Resolve-Path ../cord-review/installer-review/go/bin);$env:PATH"
python windows/package.py ../cord-review/installer-review/source.zip ../cord-review/hex09e/dist ../HexCordInstaller-0.9.exe
~~~

TypeScript, both builds, the seven inventory tests, registration and command tests, 17 family suites, Playwright panel and smoke checks, and Go installer fixtures passed. [README](README.md) lists test commands. Live Discord Canary and manual repair remain pending. The 0.8 installer and previous staging directory were retained.
