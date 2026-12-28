# Voice and typing accessibility for HexCord 0.8

All three additions start disabled. [inventory.json](../../catalog/inventory.json) identifies the compared source files and hashes. [pins.json](../../catalog/pins.json) records the archive revisions. All selected entries carry GPL-3.0-or-later headers.

| Addition | Source | Behavior and limits |
| --- | --- | --- |
| MuteAlert | TestCord `src/testcordplugins/MuteAlert/index.tsx` by FawazT | Uses Discord's existing speaking-while-muted signal. A toast appears when speech starts. Set volume above zero for a short tone. Adjust the minimum interval or include solo calls. No microphone capture, file picker, persistent audio, or patches. The reminder depends on Discord supplying the speech signal. |
| UniversalVolume | Endcord `src/plugins/UniversalVolume/index.tsx` by rootpoi, kraethis and ewlle | The Kittycord and TestCord variants also use a shared slider for current callers and new arrivals. HexCord snapshots existing local levels, skips the current user, respects manual changes, and attempts to restore unchanged levels on leave or disable. Discord may persist changes if interrupted before cleanup. This affects local playback only. VolumeBooster separately raises slider ceilings. |
| WPMTracker | TestCord `src/testcordplugins/WPMTracker/index.tsx` by TrashCord | Estimates speed over eight seconds of typed input, excluding paste. Resets after three idle seconds. Right-click a recent message sent with Enter to see its estimate. Matches on channel, author, length and a ten-second window. Formatting or rapid sends may prevent or misattribute a match. Only timestamps, counts, IDs and estimates are retained in memory, with up to 500 message results. Logout and disable clear results. |

## Other candidates

OpenCord ImageSearch repeats all four providers already present in Vencord ReverseImageSearch. MicLoopbackTester relies on an unsupported user-area integration and can toggle deafen during calls. The audio limiter variants need separate validation of native or Web Audio routing, gain, and teardown. These entries remain outside the batch.

Run `node tests/media.test.mjs ../hexcord-host` after staging. For development, append `--source` to compile the working files with the staged esbuild dependency. Python Playwright runs a disposable offline Chromium fixture with synthetic typing, mocked voice stores and a simulated settings API. Live Discord selectors, media events, local volume actions and audible playback still need Canary verification.
