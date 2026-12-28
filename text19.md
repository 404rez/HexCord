# Optional text tools in 1.9

Install and enable the desired tools, then right-click a message and open **HexCord text tools**. Each tool provides a plain-text preview and a copy action. Random results stay stable while that menu instance is open. Reopening a menu can produce a new result. No messages are sent or edited. These tools skip blocked messages, spoilers, missing text and inputs longer than 8,000 characters.

- [FlipText](https://github.com/ProbablyComputingSquid/reverse-text-vencord-plugin/blob/b07633409465ba96a4c8a65483f4610f8456f4fe/flipText.tsx) by ProbablyComputingSquid (GPL-3.0-or-later) — Turn text upside down with bidirectional glyphs, preserving links and mentions.
- [WrittenNumbers](https://github.com/Kyza/vendetta-plugins/blob/22f165eb53eec1bb90dc5d5261bf1cb28557adca/plugins/written-numbers/src/patches/sendMessage.ts) by Kyza (Unlicense) — Spell out numbers and decimals in English locally. Supports n42;; and N42;;.
- [StupidText](https://github.com/Jiuuc/VC-StupidText/blob/a358157bc0257c50d03fda10448718304e64e6d3/index.ts) by Jiuuc (GPL-3.0-or-later) — Add playful stutters, trailing pauses and escaped tildes to a message.
- [SpeakSoftly](https://github.com/LaykaKiro/SpeakSoftly/blob/480c5a9df335750a3542a8f7aee5e75d3c54ad80/src/userplugins/SpeakSoftly/index.tsx) by LaykaKiro (GPL-3.0-or-later) — Apply Discord subtext to nonempty lines while preserving fenced code.
- [Decap](https://github.com/Vendicated/its-called-vendetta-cause-its-owned-by-ven-plugins/blob/33fea50e0bbb17a5120cea7ee206a02bc9378b49/plugins/Decap/src/decap.ts) by Vendicated (BSD-3-Clause) — Lowercase title-case words while preserving acronyms, URLs and inline code.
- [AttributedQuoter](https://github.com/zerobun0/sunbird-plugins/blob/909fccabb3d89a53799a85c6590b5dcef2c806d2/plugins/quoter.js) by zerobun0 (GPL-3.0-only) — Copy a multiline Discord block quote with author attribution.
- [ChangeDiscordLink](https://github.com/jqms/enmity-plugins/blob/28d2b1cbba1478f237d10a0d7d7360cbfd89d5c1/ChangeDiscordLink/src/index.tsx) by jqms (GPL-3.0-only) — Convert Discord channel and message links to Canary or PTB URLs.
- [Meow](https://github.com/lare354/moonlight-plugins/blob/c73e7b07f9670e11c944d399ec59fb9aa891cb8f/src/meow/webpackModules/entrypoint.tsx) by lare354 (GPL-3.0-only) — Choose a random cat or dog sound for a response and copy it locally.
- [SmartCapitalization](https://github.com/dimabreus/SmartCapitalization/blob/431b5911b20256440411c5b48647712a0488f020/index.ts) by dimabreus (GPL-3.0-or-later) — Use sentence capitalization with optional per-line punctuation. Uses the original punctuation exclusions and skips command prefixes.

## Adaptation details

WrittenNumbers uses a local English converter with a maximum of 15 digits on each side of the decimal point. It accepts signed numbers and literal n/N syntax. It never evaluates expressions or calls a remote spelling service. FlipText uses the source glyph table and keeps grapheme clusters together. SpeakSoftly and AttributedQuoter output raw Markdown. ChangeDiscordLink targets the two official test clients and accepts HTTPS channel links. Meow offers two response lists. These are deliberate menu actions in place of the original mobile hotkeys, automatic outgoing patches and chat buttons. No downloaded JavaScript or TypeScript runs.

Copyright (c) 2024–2025 Vendicated and contributors. SpeakSoftly copyright (c) 2026 LaykaTheWuffinator. AttributedQuoter adapts zerobun's port of Valenced's Quoter. See the source links above for the original revisions.

## Decap license

Copyright 2023 Vendicated

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS “AS IS” AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
