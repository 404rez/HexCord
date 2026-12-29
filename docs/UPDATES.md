# Desktop releases

The Windows installer is the entry point for the update system. Versions through 2.2.1 need a manual repair with the new installer once. The desktop client checks the 100 most recent GitHub releases on launch and every six hours. It considers published stable releases with an uploaded HexCord update package. Clicking **Install update** downloads the package, verifies its signature and version, and replaces six desktop files. Restart all Discord channels to finish. Dismissing a notice leaves the installation untouched.

## Preparing a release

1. Set the new three-part version in `overlay/logic/release.json` and the installer label in `windows/package.py`. Follow [the build instructions](BUILD.md) using a fresh pinned host.
2. Run `node tests/releases.test.mjs ../hexcord-host`.
3. On the signing machine, run `node scripts/sign-update.mjs ../hexcord-host/dist ..`. This requires the matching Ed25519 private key in `~/.hexcord-release/signing.pem`. Keep the key private and backed up outside the repository. The public key is embedded in prior clients.
4. Upload the installer, checksum file and generated `.hcu` as assets of the matching GitHub release, e.g. `v2.2.3` with `HexCord-2.2.3.hcu`. Publishing a newer stable release makes it discoverable. Never attach the signing key.
5. If the installation has changed on disk, restart all clients before retrying. The updater keeps the old desktop files in `%APPDATA%\HexCord\before-<version>`. Repair with the current installer if needed.

## Activity

**Settings → HexCord → Share installation activity** is off by default. When enabled, the desktop client sends a random installation key once per minute over HTTPS. Each channel on the same Windows profile shares one key. Disabling the switch removes the local key and stops further check-ins. Re-enabling generates a new key.

The relay stores a hash of the key and the last check-in time. The dashboard reports installations seen within three minutes and within 30 days. It edits one Discord message and refreshes unchanged counts every five minutes. Expired entries are removed. The endpoint is public and counts are approximate. Multiple computers, resets and synthetic requests can change the totals. No Discord account details, message content or device fingerprints are included in check-ins. Cloudflare and the host process connection metadata. GitHub installer downloads are reported separately.

The webhook and tunnel credentials live only on the relay host. The relay binds to loopback and serves only `GET /health` and `POST /v1/pulse`. Neither endpoint returns the counts.
