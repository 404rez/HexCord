# Community menu actions in HexCord 1.7

These seven independent packages use restricted local adapters. Installation downloads the exact source revisions linked below. HexCord verifies their hashes and extracts the relevant menu labels, IDs, search endpoint or selectors as data. The original code never runs. Enable packages individually after installation.

## Controls and scope

- **SteamDBSearch** opens a SteamDB app search for up to 500 selected characters from the message menu. The selection goes to SteamDB only on click. Existing web search tools already cover Google and DuckDuckGo.
- **CopyServerIcon** adds Copy Icon URL to the server menu when a Discord-hosted server icon exists. The clipboard receives the URL.
- **CopyImagePNG** copies a Discord PNG, WebP, JPEG or GIF attachment as PNG from image and message menus. The adapter uses an original attachment URL with resize parameters removed. Supported types are JPEG, PNG, WebP and GIF. Animated images copy as one frame. Requires an attachment of at most 8 MiB, no redirects, at most 16 megapixels and Clipboard API support. Disabling aborts the request.
- **CopyMentions** copies channel and thread mentions from their respective menus and role mentions from the developer menu for a role in the current server. DMs, categories and the server-wide role are skipped. Existing CopyUserMention handles individual user mentions. The adapter omits autocomplete patches and command lookups.
- **SelectionWordCount** shows the Unicode code point and whitespace-delimited word counts for selected text in the message menu. With no selection, it counts the message or first forwarded snapshot, including short messages. This is separate from the built-in WordCount footer.
- **HideRoleBadges** adds a server menu toggle for role icons in chat and the member list. Choices last until the package stops. The client must expose recognizable role icon selectors.
- **RevealURL** shows the HTTPS origin and path after links whose visible text differs from their destination. The adapter omits credentials, query parameters and fragments, uses plain text and skips non-HTTPS destinations. No network requests are made.

## Credits and pinned sources

- [dimon222/betterdiscord_steamdb_search](https://github.com/dimon222/betterdiscord_steamdb_search/blob/362fdca3ae044ec974766ddad366e55c2c1447e8/steamdb_search_menu.plugin.js) · MIT
- [qwerty-mods/copy-server-icon](https://github.com/qwerty-mods/copy-server-icon/blob/7c8bfbd978abcdd4cff6f963e0cc1fe8103d42a8/index.js) · MIT
- [Mooshieblob1/copy-webp](https://github.com/Mooshieblob1/copy-webp/blob/6eec4fc75322761326fe9c5af56861d2877d4bc4/index.tsx) · GPL-3.0-or-later
- [naystie/vc-copyMentions](https://github.com/naystie/vc-copyMentions/blob/207a800e4bb366a93cdc377f3783433064a68ac9/index.tsx) · GPL-3.0-or-later
- [BharathBala21/Vencord_Plugins](https://github.com/BharathBala21/Vencord_Plugins/blob/af56b372dd60f8b55a8fc67dcaf851b89667bd2a/wordCount/index.tsx) · GPL-3.0-or-later
- [iPixelGalaxy/userplugins](https://github.com/iPixelGalaxy/userplugins/blob/f8f0c45dbb228a7dbd79fa3aedad56bacb986713/hideRoleBadges/index.tsx) · GPL-3.0-or-later
- [noatblok/BDRevealURL](https://github.com/noatblok/BDRevealURL/blob/c2520d4de0dc3768da1ccea5b77956e48ac9373a/src/RevealURL/index.js) · ISC

CopyImagePNG is based on work by Mooshie and contributors, copyright 2026. CopyMentions by Nays, SelectionWordCount by pirate_6581 and HideRoleBadges by Vendicated and contributors are copyright 2026. Their GPL-3.0-or-later notices apply to the corresponding adaptations. See [GPL](../../LICENSE).

### MIT notices

SteamDBSearch is adapted from Dmitry Romanenko's search plugin. CopyServerIcon is adapted from 12944qwerty's plugin with lazy context-menu code credited upstream to SammCheese.

MIT License

Copyright (c) 2017 Dmitry Romanenko

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

MIT License

Copyright (c) 2021 12944qwerty

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.


### RevealURL

The [package metadata](https://github.com/noatblok/BDRevealURL/blob/c2520d4de0dc3768da1ccea5b77956e48ac9373a/package.json) specifies ISC. Original work by noatblok. HexCord implements its own display logic.

Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
