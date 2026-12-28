# HexCord 0.8 appearance review

Each entry is optional. [Pinned revisions](../../catalog/pins.json) and the project, path and hash fields in [inventory.json](../../catalog/inventory.json) identify the archive sources. These adaptations retain GPL-3.0-or-later notices. Only the local implementations run.

| Addition | Reviewed entry point | Integration decisions |
| --- | --- | --- |
| CleanerDiscord | Endcord `src/plugins/cleanerDiscord/index.tsx` | Keep separate Active Now, Quests and boost controls. Avoid global label matches that could hide messages. HideSidebarTabs, HideChatButtons and HideNitroUpsells already cover the related controls. Discord CSS class changes may affect matching. |
| PrivacyCurtain | Endcord `src/plugins/privacyCurtain/index.tsx` | Cover after 1–120 idle minutes, optionally on blur. Active videos defer idle hiding. Activity restores the view. This visual cover provides no authentication or protection against notifications, top-layer dialogs, keyboard input or assistive technology. |
| Title | Equicord `src/equicordplugins/title/index.ts` | Compared the shared title patch and different fork prefixes. Observe the HTML title so the prefix can be removed without a restart. Optional prefix-only mode hides the channel in that title. Native frames may use a separate title. |
| FontLoader | Equicord `src/equicordplugins/fontLoader/index.tsx` | The variants depend on Google Fonts. Use an installed family by default. Enter an exact family name and explicitly opt in to remote loading to contact fonts.googleapis.com and fonts.gstatic.com. No live search requests. Host policy can block the stylesheet. Code blocks are independently configurable. |
| MotionBlur | Endcord `src/plugins/motionBlur/index.tsx` | Limit the animated filter to chat. Scroll and channel transitions can be enabled separately. The OS reduced-motion preference and DisableAnimations suppress new effects. No continuous pointer tracking. |
| LivingAccent | TestCord `src/testcordplugins/LivingAccent/index.tsx` and Kittycord `src/kittycordplugins/livingAccent/index.tsx` | Use the player event structure in pinned SpotifyControls. Accept only anonymous album image requests to i.scdn.co with a hex image ID. Apply a lightened sampled tint on the next playing event. Optionally include theme variables. Pausing, unsupported URLs or failed reads restore the selected accent. Neither fork's music panel is required. |

## Deferred comparisons

- CursorBuddy overlaps the existing Oneko plugin and relies on remote sprites. A merged implementation would need asset review.
- HideMutedCategories from TestCord needs verification of Discord's private category model and render levels to avoid losing selected channels or mentions.
- The other title and font variants represent the same features and do not receive additional registrations.

Run `node tests/appearance.test.mjs ../hexcord-host` after staging, with the same Python Playwright and Chromium setup as the panel tests. The browser runs offline with simulated settings, player events, album pixels and idle time. Verify Discord selectors, Spotify artwork and any optional font requests separately in Canary.
