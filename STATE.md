# HexCord 1.0 build record

The local staging directory is cord-review/hex10f. Pinned upstream 39263b01c71bc93d0c31dab5df4d28dfc99f29aa used the cached dependencies from hex07c. [Host fingerprints](overlay/host.json) and [plugin provenance](overlay/ports.json) track the source inputs. No process offsets or native structure layouts are used.

HexCordInstaller-1.0.exe is an unsigned AMD64 Windows GUI executable, 19,200,000 bytes, PE TimeDateStamp 0. SHA-256 is 80c66f0c7e656a323189a78137d8326092aa65429c4912ceca5c27f8e12025ff. The bundled patcher, preload, renderer JS and CSS and both legal notice files were compared byte-for-byte against dist. The desktop renderer SHA-256 is 6a773be093043af031a5f1503ace46f64c0a5a558d69fb3eb0161f58100e04a3.

From the staged directory in PowerShell, the local build used these commands.

~~~powershell
$env:VENCORD_HASH="39263b0"
$env:VENCORD_REMOTE="404rez/PrismDock"
node node_modules/typescript/bin/tsc --noEmit
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/build.mjs --disable-updater
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/buildWeb.mjs --disable-updater
Set-Location ../../PrismDock
$env:PATH="$(Resolve-Path ../cord-review/installer-review/go/bin);$env:PATH"
python windows/package.py ../cord-review/installer-review/source.zip ../cord-review/hex10f/dist ../HexCordInstaller-1.0.exe
~~~

TypeScript, both builds, the seven inventory tests, registration and command tests, 21 family suites, Playwright panel and smoke checks, and Go installer fixtures passed. [README](README.md) lists test commands. Live Discord Canary and manual repair remain pending. The 0.9 installer and previous staging directory were retained.
