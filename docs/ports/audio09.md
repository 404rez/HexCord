# HexCord 0.9 media and voice review

All additions start disabled. [Pinned sources](../../catalog/pins.json) and [inventory hashes](../../catalog/inventory.json) identify the archives. Each local implementation preserves the GPL-3.0-or-later notice. Paths below are relative to the source repository's `src` directory.

| Addition | Source | What to try |
| --- | --- | --- |
| BetterAudioPlayer | Equicord `equicordplugins/betterAudioPlayer.desktop` | Select **Visualize** on supported audio attachments, then press play. Choose a waveform color and toggle spectrum bars or waveform. A separate player leaves Discord's original playback graph untouched. Only Discord attachment hosts are allowed. Anonymous playback and visualization depend on CDN CORS. Reduced motion suppresses continuous redraw. |
| ClickToUnmute | TestCord `testcordplugins/ClickToUnmute` | Use the **Unmute** action on a locally muted person's member list or DM row. Defaults to callers in your current channel. Uses Vencord decorators instead of the fork's voice-row patch. |
| FavoriteGifSearch | OpenCord `plugins/favGifSearch` | Alt+Shift+G opens a search dialog over cached favorites. Search by path or include the domain. Toggle fuzzy matching. Select a result to copy its link. Shows up to 100 matches without fetching GIFs or posting messages. Signed links may expire. |
| KeyboardSounds | Equicord `equicordplugins/keyboardSounds` | Choose volume and soft or sharp local clicks, with optional Enter and Backspace variants. The fork sound packs rely on an unavailable audio API. The adaptation synthesizes original clicks and stores no typed content. |
| MicLoopbackTester | Equicord `equicordplugins/micLoopbackTester` | Use headphones and select **Start mic test** in plugin settings outside calls. Stop manually or after 5–30 seconds. Blur, a call change, logout and disable also request a stop. The original UserAreaAPI dependency and automatic deafen are omitted. Requires Discord's loopback action. |
| ZipPreview | Equicord `equicordplugins/zipPreview` | Select **List files** on a small Discord ZIP attachment. Reads the directory on demand with size, host, timeout and concurrency limits. Shows up to 250 filenames and reported sizes. Does not extract entries. ZIP64, split archives, missing lengths, expired links and blocked cross-origin requests may be unavailable. |

SongLink requires third-party lookups of links from messages. VoiceStats records time spent with individuals. Neither was included. ImageSearch remains covered by Vencord ReverseImageSearch.

Run `node tests/audio09.test.mjs ../hexcord-host` with Python Playwright and Chromium. Offline tests exercise synthetic keyboard input, player controls, ZIP parsing, invalid archives, host restrictions, GIF search and mocked local voice actions. They do not use a microphone, Discord account or real attachments. Verify live voice and CDN behavior separately on Canary.
