# HexCord 0.8 build record

The local staging directory is cord-review/hex08d. Pinned upstream 39263b01c71bc93d0c31dab5df4d28dfc99f29aa used the cached dependencies from hex07c. [Host fingerprints](overlay/host.json) and [plugin provenance](overlay/ports.json) track the source inputs. No process offsets or native structure layouts are used.

HexCordInstaller-0.8.exe is an unsigned AMD64 Windows GUI executable, 18,902,016 bytes, PE TimeDateStamp 0. SHA-256 is e8dcd436e52bb751e914dcb233b61b84c93bdfdd0e48ec51a4a10ba4268da5b4. The bundled patcher, preload, renderer JS and CSS and both legal notice files were compared byte-for-byte against dist. The desktop renderer SHA-256 is 81f89aef4d7ef5e7b7cdf28cb654935032c3e5eafa7655f2af6f274f32df3f4d.

From the staged directory in PowerShell, the local build used these commands.

~~~powershell
$env:VENCORD_HASH="39263b0"
$env:VENCORD_REMOTE="404rez/PrismDock"
node node_modules/typescript/bin/tsc --noEmit
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/build.mjs --disable-updater
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/buildWeb.mjs --disable-updater
Set-Location ../../PrismDock
$env:PATH="$(Resolve-Path ../cord-review/installer-review/go/bin);$env:PATH"
python windows/package.py ../cord-review/installer-review/source.zip ../cord-review/hex08d/dist ../HexCordInstaller-0.8.exe
~~~

TypeScript, both builds, the seven inventory tests, registration and command tests, five family suites, Playwright panel and smoke checks, and Go installer fixtures passed. [README](README.md) lists test commands. Live Discord Canary and manual repair remain pending. The 0.7 installer and previous staging directory were retained.
