# HexCord 1.4 media and activity

The [manifest](../../catalog/media14.json) lists nine optional additions. The [remaining review](../../catalog/media14.review.json) accounts for the other three groups. Reference paths appear in the source files. The features below use the pinned host and narrower service integrations than several archived variants.

## Windows media sessions

- **MusicControls** has Previous, Play or pause, Next and Refresh controls in settings, plus toolbox actions. Windows selects the active session. Some players do not expose all actions. There is no lyrics provider.
- **AppleMusicRichPresence** shares playback from a named Apple Music or iTunes Windows session. **AMRPCStatusDisplayType** depends on that plugin and enabling it can enable Apple Music sharing. Choose application, artist or title and optionally receive start and stop notifications. Turn off both plugins to stop sharing.
- **YMusicSync** shares a named Yandex Music session and supplies playback controls in settings. It uses local Windows controls instead of a linked cloud account.
- **SoundcloudRPC** shares a named SoundCloud Windows session. A tab reporting a generic browser name is intentionally ignored. This version does not run the archived WebNowPlaying socket server.

Enabling one of the three player integrations publishes the current playing title as Discord activity. The artist, album, listening type and refresh interval are configurable. Pausing, logging out or disabling clears that plugin's activity. The toolbox refreshes a session after a failure. No player cookies, audio, artwork or remote metadata provider are needed.

The shared native helper adapts the Kittycord Apple Music WinRT reader. A fixed Windows PowerShell script receives only approved app names and playback actions on standard input. The bridge checks the originating Discord frame and enabled plugin, rejects unrecognized commands and releases its worker on timeout or teardown. Windows PowerShell and Windows media session support are required.

## Other controls

- **SteamStatusSync** maps Discord online, idle, invisible and Do Not Disturb changes to the installed Steam client's friends status protocol. Do Not Disturb defaults to leaving Steam unchanged. An optional switch requests invisible when game sharing is off. Offline disconnects Steam Chat. Turning off sync stops subsequent requests and leaves the last Steam status in place.
- **RichPresence** shares one source at a time after a button click. Select a stats.fm username or local tosu on port 24050. The desktop client may prompt for permission and restart before querying stats.fm. Only metadata is read. Stop sharing in settings or the toolbox.
- **CrossPlatform** checks a Discord friend against a platform ID you supply. Enter SteamID64 and a Steam Web API key or a Minecraft UUID and Hypixel API key. A button performs one request to that provider. Keys are cleared from the field, used in request headers and never saved by HexCord. Discord IDs are checked locally. There is no background polling or profile injection.
- **YouTubePlayer** takes a user-selected HTTPS YouTube watch, short, embed or youtu.be link in settings or the toolbox. Only its video ID goes to a floating sandboxed desktop window. The site receives ordinary web traffic, including your IP address. The session has no Discord cookies or preload. Closing the window discards temporary storage. Some videos require an account or unsupported browser features.

## Verification

Run the following with a staged host.

~~~powershell
node tests/media14.test.mjs ../cord-review/hex14a
~~~

Tests use fake IPC senders, media sessions, provider responses, activity stores and browser windows. They verify handler restrictions, metadata, cancellation, input validation, isolated playback windows and cleanup. Live Discord, Windows media recognition, Steam status handling, service responses and actual playback remain unverified.
