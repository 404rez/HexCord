# HexCord 1.3 build record

The local staging directory is cord-review/hex13e. Pinned upstream 39263b01c71bc93d0c31dab5df4d28dfc99f29aa used the cached dependencies from hex07c. [Host fingerprints](overlay/host.json) and [plugin provenance](overlay/ports.json) track the source inputs. No process offsets or native structure layouts are used.

HexCordInstaller-1.3.exe is an unsigned AMD64 Windows GUI executable, 19,935,232 bytes, PE TimeDateStamp 0. SHA-256 is 189a0077e7ba0b1012c6fd64ba47aa19c687053b7b84be74570313607da36db7. The bundled patcher, preload, renderer JS and CSS and both legal notice files were compared byte-for-byte against dist. The desktop renderer SHA-256 is 6a8c35f6a01cd88cc2da06b9aebccf58fa9cad968eba36d34a507c25b2f53527.

From the staged directory in PowerShell, the local build used these commands.

~~~powershell
$env:VENCORD_HASH="39263b0"
$env:VENCORD_REMOTE="404rez/PrismDock"
node node_modules/typescript/bin/tsc --noEmit
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/build.mjs --disable-updater
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/buildWeb.mjs --disable-updater
Set-Location ../../PrismDock
$env:PATH="$(Resolve-Path ../cord-review/installer-review/go/bin);$env:PATH"
python windows/package.py ../cord-review/installer-review/source.zip ../cord-review/hex13e/dist ../HexCordInstaller-1.3.exe
~~~

TypeScript, both builds, the eight inventory tests, registration and command tests, 33 family suites, Playwright panel and smoke checks, and Go installer fixtures passed. [README](README.md) lists test commands. Live Discord Canary and manual repair remain pending. The 1.2 installer and previous staging directory were retained.
