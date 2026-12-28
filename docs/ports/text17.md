# HexCord 1.7 community text tools

Install these through Community plugins, review the selected sources and enable each under Installed. Each [pinned package](../../catalog/text17.json) supplies data to a local adapter. None of these tools sends messages, runs downloaded JavaScript, uploads message text or reads clipboard contents. Clipboard output stays under your control. Right-click a message to use the copy tools.

- **TextToEmoji** uses Nimplex’s letter, number, punctuation and Polish character replacements. Uppercase input also works.
- **ChemWords** uses ElonGates’ 4,590-entry English element-name dictionary. Unknown words are retained. The [upstream package manifest](https://github.com/a55uka/Chem-Words/blob/39e094622eea1ed874f85f66768ae1bf80f1993b/manifest.json) identifies the MIT license.
- **TimestampSender** uses 8mbe’s seven Discord timestamp formats with the selected message's send time. Choose the desired format and paste the copied markup where needed.
- **ReplaceTimestamps** uses SpoonMcForky’s format choices to convert 24-hour clock times and AM/PM times in copied message text. Dates are interpreted as today in your local time zone. No automatic replacements or custom prefixes. The repository license is GPL v3.
- **VideoLink** uses MadamJazzy’s link format with the current Discord domain. Right-click an accessible voice or stage channel to copy its link.
- **CopyCommandFormat** uses AtomicTyler1’s format action on the developer menu for slash-command descriptions. Requires developer mode and a Discord build exposing the command name and ID. No unrelated ID lookup.
- **SpoilerRoulette** applies SriganeshG’s default strong media blur and random static hue shifts until spoilers are revealed. The adapter uses 24 color steps with no motion. It does not change what recipients see. Copyright (c) 2026 Vendicated and contributors, GPL-3.0-or-later.
- **WordleBlocker** uses ScottishHaze’s lists of puzzle names plus square emoji runs to hide matching rendered message content locally. It may match unrelated scores and does not modify message histories. Only literal names are extracted from the source, never external expressions.

These are scoped adaptations. Original Powercord command workflows use client menus in HexCord. Underlying source layouts, developer menu targets and individual CSS selectors may change. The tests use isolated host fixtures. Run `node tests/text17.test.mjs ../cord-review/hex17a` with the actual stage path. Cached packages in the stage's sibling `addons17` folder are hash-checked when available. Otherwise tests use synthetic source markers.

## MIT notices

ChemWords by ElonGates (a55uka), TextToEmoji by Nimplex, TimestampSender by 8mbe, VideoLink by MadamJazzy and CopyCommandFormat by AtomicTyler1.

Copyright (c) 2020 Nimplex
Copyright (c) 2022 Anime forever
Copyright (c) 2019 MadamJazzy
Copyright (c) 2025 Atomic();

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
