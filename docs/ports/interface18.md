# HexCord 1.8 interface downloads

These local [handlers](../../overlay/logic/interface18.tsx) extract constants from verified third-party sources. Disabling each handler aborts its event listeners and restores its styles.

- [StreamZoom](https://github.com/Zam6969/StreamZoom/blob/928eab76046127560fbcc264cb3719a6f95becb4/StreamZoom/index.ts) by Zam6969 (GPL-3.0-or-later) — Ctrl + wheel over a stream to zoom. Middle-drag to pan and double middle-click to reset.
- [MessageFocus](https://github.com/Yeove/211_Discord_Vencord_Plugin_FocusMode/blob/122dd7a40b6bc13fe7071f73494ea199bf8838a3/index.ts) by Yeove (GPL-3.0-or-later) — Ctrl + Space toggles a message-only view, hiding side panels.
- [NavigateOnMouseDown](https://github.com/Legend-Master/discord-navigate-on-mouse-down/blob/2ea51c568649462a9703662430fac58b32372ec3/NavigateOnMouseDown.plugin.js) by Legend-Master (MIT) — Open channels, DMs and servers on left press instead of release.
- [NormaliseRoleColours](https://github.com/jRazzak/BetterDiscord_NormaliseRoleColours/blob/51cd05497ac1eb4da767cae9b7158f4efc7a3a1f/NormaliseRoleColours.plugin.js) by jRazzak (MIT) — Replace role gradients with the first role color for easier reading.
- [ConfirmBeforeCall](https://github.com/overspend1/callbuttonmod/blob/99d006978a1e1251ff9a164ac85f47d116d54aff/confirmBeforeCall/index.tsx) by overspend1 (GPL-3.0-or-later) — Ask before starting a voice or video call using the English call buttons.

MessageFocus uses the default shortcut from Yeove's FocusMode. The built-in FocusMode dims panels instead. StreamZoom tracks one stream at a time and resets when you start adjusting another. Navigation uses Discord's channel links and server identifiers. Call confirmation depends on English accessible labels. Themes and future Discord updates can change selectors.

StreamZoom copyright (c) 2025 CuteZam. FocusMode copyright (c) 2026 Vendicated and contributors. ConfirmBeforeCall copyright (c) 2026 contributors. See [MIT notices](../COMMUNITY-LICENSES.md) for the other two sources.
