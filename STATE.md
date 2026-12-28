# HexCord 1.1 build record

The local staging directory is cord-review/hex11g. Pinned upstream 39263b01c71bc93d0c31dab5df4d28dfc99f29aa used the cached dependencies from hex07c. [Host fingerprints](overlay/host.json) and [plugin provenance](overlay/ports.json) track the source inputs. No process offsets or native structure layouts are used.

HexCordInstaller-1.1.exe is an unsigned AMD64 Windows GUI executable, 19,421,696 bytes, PE TimeDateStamp 0. SHA-256 is 941421b35d65c60ef7f517098afaf565eb657fdf0b4697c39ee358a8c8b6bcd8. The bundled patcher, preload, renderer JS and CSS and both legal notice files were compared byte-for-byte against dist. The desktop renderer SHA-256 is 97baa1b33573186384b323b75750ae3024c01f42c99c08faeb6cac1ec0f03d04.

From the staged directory in PowerShell, the local build used these commands.

~~~powershell
$env:VENCORD_HASH="39263b0"
$env:VENCORD_REMOTE="404rez/PrismDock"
node node_modules/typescript/bin/tsc --noEmit
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/build.mjs --disable-updater
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/buildWeb.mjs --disable-updater
Set-Location ../../PrismDock
$env:PATH="$(Resolve-Path ../cord-review/installer-review/go/bin);$env:PATH"
python windows/package.py ../cord-review/installer-review/source.zip ../cord-review/hex11g/dist ../HexCordInstaller-1.1.exe
~~~

TypeScript, both builds, the seven inventory tests, registration and command tests, 25 family suites, Playwright panel and smoke checks, and Go installer fixtures passed. [README](README.md) lists test commands. Live Discord Canary and manual repair remain pending. The 1.0 installer and previous staging directory were retained.
