# HexCord 2.2.1 release verification

| Windows installer | Value |
| --- | --- |
| File | HexCordInstaller-2.2.1.exe |
| Architecture | AMD64 |
| PE TimeDateStamp | 0 |
| Bytes | 21,740,544 |
| SHA-256 | e5ecece39cc6784030721fdddda00991b18e6b98e16e1010f17037c0b490cb08 |

[Build prerequisites and staging](docs/BUILD.md) · [Source pins](catalog/pins.json)

After staging the pinned host, run the following from the repository root. The host and installer archive are sibling paths.

~~~powershell
Push-Location ../hexcord-host
$env:VENCORD_HASH="39263b0"
$env:VENCORD_REMOTE="404rez/HexCord"
node node_modules/typescript/bin/tsc --noEmit
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/build.mjs --disable-updater
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/buildWeb.mjs --disable-updater
Pop-Location
python windows/package.py ../installer-source.zip ../hexcord-host/dist ../HexCordInstaller-2.2.1.exe
Get-FileHash ../HexCordInstaller-2.2.1.exe -Algorithm SHA256
~~~

## Checks for 2.2.1

- Live Windows Canary 1.0.1445 reproduced React error 310 on the original release. The fixed build opened successfully and reflected a renamed tab in the sidebar, breadcrumb, accessible heading, editor heading, enable switch and settings search.
- The custom label and input value persisted after a full process restart. Restoring the default and restarting again cleared the override. Repeated navigation between Patch Helper and Larp succeeded.
- TypeScript, desktop and web builds, plugin registry, Larp browser fixture, installer and migration checks. All six embedded desktop files matched the installed payloads.
- Standard package with no native voice replacement. No live voice call was tested.
