# HexCord 1.9 community actions

Right-click a message and choose **HexCord text tools**. Only explicit lookup actions contact third parties. Select a short passage first. No messages are sent. All handlers detach on disable. HTTP lookups depend on the provider and the client's network policies.

- [ShowMyTime](https://github.com/Arthurdevon/showMyTime-vencord-plugin/blob/85d4546f86d4edf4b20f840f562ab6eaf925aafd/src/plugins/showMyTime/index.tsx) by Arthurdevon (GPL-3.0-only) — Copy a timestamp in any of seven formats from a selected local date or the current time.
- [Pyramid](https://github.com/kevinle3212/powercord-pyramid/blob/7dfbbbaee822366a09a83bebe3afd27b84bd48fc/index.js) by kevinle3212 (MIT) — Preview or copy an ASCII pyramid. Select a height between 1 and 40 or use the default.
- [XkcdFetcher](https://github.com/InfectedGriffon/vencord-xkcd-fetcher/blob/af8d856545b58bdc4082ab86be1d35511cb2d906/index.ts) by InfectedGriffon (MIT) — Open the latest, random or selected numbered comic on xkcd.com.
- [UrbanDictionary](https://github.com/YliasR/mystics-plugins/blob/9d0ee76b518df803aecf9bf58c3f8e2bc27bc528/plugins/urbanDictionary/sunbird/urban-dictionary.js) by YliasR (GPL-3.0-or-later) — Send selected text to Urban Dictionary on request for an inline slang definition and example.
- [WikiSearch](https://github.com/KrstlSkll69/wikiSearch/blob/457762d5ced4fd58cd145a1e3b38dc70cec35460/index.tsx) by KrstlSkll69 (GPL-3.0-or-later) — Look up selected text on English Wikipedia and preview article summaries locally.
- [SharePlugins](https://github.com/qwerty-mods/share-plugins/blob/39b4a8f78db2a59c9dc2de2372b44c5b86f78795/index.js) by qwerty-mods (MIT) — Select all or part of a community package name and copy its source link for sharing.
- [YoutubeDescription](https://github.com/KeiraOMG0/youtubeDescription/blob/230c4e38b99d142d06798355b753771b118bee05/index.tsx) by KeiraOMG0 (GPL-3.0-or-later) — Preview the first 50 characters or full cached YouTube descriptions under a message.
- [SaveEmojiSource](https://github.com/ia74/save-emoji-source/blob/0a8aedfae97269b8ba7ccddd1e52968b60f076ea/src/index.tsx) by ia74 (GPL-3.0-only) — Save custom emoji from a message as PNG or animated GIF from Discord's CDN.
- [UploadFromLinks](https://github.com/Juby210/upload-from-links/blob/bf98dc42511a0e053037acc23a9a938273137cc1/index.js) by Juby210 (MIT) — Stage a Discord CDN media link in the current channel's upload prompt for review.
- [SocialEmbedFixer](https://github.com/brainage04/SocialEmbedFixer/blob/90d31be0af42e3ae497771308c9ef35d9e03cb9c/common/embedUrls.ts) by brainage04 (MIT) — Convert existing X and Instagram mirror links back to originals or switch providers in the clipboard.

Instead of commands, these adapters use menu actions. ShowMyTime accepts YYYY-MM-DD with optional HH:mm and seconds. XkcdFetcher uses official comic pages instead of a proxy and automatic image posting. SharePlugins revives the retired Powercord search for plugins and themes, using HexCord's community manifest instead of scanning local Git folders. UrbanDictionary uses the local output mode from mystic’s Sunbird port. WikiSearch by Samu shows up to three matches as plain text. YoutubeDescription uses Discord’s cached data. SaveEmojiSource uses Discord’s emoji CDN instead of the mobile camera roll. UploadFromLinks accepts Discord CDN image, audio and video links up to 8 MiB. Local paths and auto-send are disabled. SocialEmbedFixer supports X and Instagram, including service-to-service links in existing messages. The adapter does not replace outgoing messages or request remote previews.

These tools never load remote code or adjust Discord security policies.

## MIT notices

MIT License

Copyright (c) 2021-Present Kevin K. Le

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

Copyright (c) 2022 InfectedGriffon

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

Copyright 2021 12944qwerty

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

MIT License

Copyright (c) 2020 Juby210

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

Copyright 2026 brainage04

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the “Software”), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
