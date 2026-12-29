# HexCord 2.2.3 · Windows release verification

- AMD64 installer, 21,800,448 bytes, PE TimeDateStamp 0. SHA-256 `19d1c912c33c10018c0c66323e85ff57c9e688af22fd21d081a14e57a5d182d4`.
- Ed25519 signed update, 1,348,546 bytes. SHA-256 `30e2b08eeb08740ccf0dc1b46f90d6ab561dd7a812beecde2657dfb60ea5e1be`.
- The 2.2.2 updater verified and installed the release package in a temporary copy. The backup matched the previous payload. All six updated files matched the desktop build and the embedded installer files.
- Desktop and web builds, TypeScript, 57 JavaScript suites, nine inventory checks and the standard Windows installer and migration tests passed.
- All six Larp sections and 178 sidebar choices were checked on Stable 1.0.9275 before the version bump. Sharing was tested with mocked requests.
- [Build instructions](docs/BUILD.md) · [Signing and publishing](docs/UPDATES.md)

# HexCord 2.2.2 · Windows release verification

- AMD64 installer, 21,794,816 bytes, PE TimeDateStamp 0. SHA-256 `bc20b3710ee1a4321d87380d9304c5e19b6cb6b0acf83432fa57d17d511e1881`.
- Signed update SHA-256 `a2d9df397bf18b3ba0407760f177ca4dfcd8ed7269251e38f74ec01ab029c0c3`.
- Build with [these commands](docs/BUILD.md). Sign with `node scripts/sign-update.mjs ../hexcord-host/dist ..`. See [release operations](docs/UPDATES.md).
- TypeScript, desktop and web builds, 57 JavaScript suites, nine inventory tests and Windows installer fixtures passed.
- All six installed desktop files matched the build and embedded installer files. Stable 1.0.9275 and Canary 1.0.1445 opened the community grid, profile badges and 178-icon picker. PTB and Development passed installer fixtures only.
- Stable and Canary reported EnableStereo enabled. Applying the plugin replacement to the loaded codec source produced a two-channel 48 kHz Opus configuration. Synthetic WebCodecs tests separated 600 Hz and 1200 Hz tones. No remote listener test.
- Native notice preview rendered at 48 pixels on Stable. Simulated signed release installation, backup, version, tamper and sender tests passed. No public release was required for this test.
- Relay health returned HTTP 204. Two identical synthetic check-ins produced one online installation and updated the same Discord message. Test data was removed.

## Sidebar icon picker

Canary 1.0.1445 displayed 178 choices. Selecting Crown changed only the preview until Save. The saved icon survived panel navigation and a full process restart. Discarding Moon preserved Crown. Reset icon restored the mask without changing the custom name. The browser fixture also checked all SVG bounds and invalid stored keys.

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
