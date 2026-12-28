# HexCord 2.2.0 release verification

| Windows installer | Value |
| --- | --- |
| File | HexCordInstaller-2.2.0.exe |
| Architecture | AMD64 |
| PE TimeDateStamp | 0 |
| Bytes | 21,740,032 |
| SHA-256 | 0a07f04eadc33f8e5e46caef3586e2fe54a4cc2a16d2e12ecdf0be43cfcf3439 |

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
python windows/package.py ../installer-source.zip ../hexcord-host/dist ../HexCordInstaller-2.2.0.exe
Get-FileHash ../HexCordInstaller-2.2.0.exe -Algorithm SHA256
~~~

## Checks

- TypeScript, desktop and browser builds, extension registration and offline studio smoke checks.
- Nine inventory tests, 56 JavaScript suites and the bundled plugin registry.
- Chromium fixtures for the library, grid, community installation and Larp, including label save, reload, discard and reset.
- Windows installer and migration tests in temporary directories. All six embedded desktop files matched the build outputs byte for byte.

The public package uses the standard voice module. The optional native replacement test is skipped. Browser fixtures use simulated accounts and pinned package responses. This release was not tested in a live call.
