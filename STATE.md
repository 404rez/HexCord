# HexCord 1.2 build record

The local staging directory is cord-review/hex12e. Pinned upstream 39263b01c71bc93d0c31dab5df4d28dfc99f29aa used the cached dependencies from hex07c. [Host fingerprints](overlay/host.json) and [plugin provenance](overlay/ports.json) track the source inputs. No process offsets or native structure layouts are used.

HexCordInstaller-1.2.exe is an unsigned AMD64 Windows GUI executable, 19,827,712 bytes, PE TimeDateStamp 0. SHA-256 is d677ea79709bc28a3dffc7d5dcd83b7599ac077c9abd6dc788c90e11e0c62bc8. The bundled patcher, preload, renderer JS and CSS and both legal notice files were compared byte-for-byte against dist. The desktop renderer SHA-256 is ca908e52b074c0ac97c78b422d09a490c5bc19f8e6777f6cde84c046cea9ca80.

From the staged directory in PowerShell, the local build used these commands.

~~~powershell
$env:VENCORD_HASH="39263b0"
$env:VENCORD_REMOTE="404rez/PrismDock"
node node_modules/typescript/bin/tsc --noEmit
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/build.mjs --disable-updater
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/buildWeb.mjs --disable-updater
Set-Location ../../PrismDock
$env:PATH="$(Resolve-Path ../cord-review/installer-review/go/bin);$env:PATH"
python windows/package.py ../cord-review/installer-review/source.zip ../cord-review/hex12e/dist ../HexCordInstaller-1.2.exe
~~~

TypeScript, both builds, the seven inventory tests, registration and command tests, 29 family suites, Playwright panel and smoke checks, and Go installer fixtures passed. [README](README.md) lists test commands. Live Discord Canary and manual repair remain pending. The 1.1 installer and previous staging directory were retained.
