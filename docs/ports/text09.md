# HexCord 0.9 text and composer review

Run `node tests/text09.test.mjs ../hexcord-host` and `node tests/messaging.test.mjs ../hexcord-host` after staging. These suites use simulated Discord APIs and a canvas double. Check the actual quote image, editor behavior and sends in Canary before relying on them.

- **SecretGuard** checks outgoing text before and after the shared composer transforms and checks edits separately. It stops likely secret disclosures and shows only a category. Endcord's second-press override and cached original text were removed. Password and card-number checks are configurable. Detection is heuristic and cannot check attachments or other send paths.
- **GrammarFix** combines TestCord Grammar's contraction and exclusion behavior with GrammarFix's sentence capitalization and optional final punctuation. It skips likely links, commands, mentions and code. No dictionary is fetched. Grammar is left catalog-only to avoid duplicate transforms.
- **EmbeddedURLs** adapts TestCord's configurable social embed hosts, retaining exact host checks and skipping code and angle-bracketed links. Single-link mode is the default. Rewritten URLs strip queries and fragments. The replacement address is sent to the channel and a third-party provider may receive the post path when a preview loads. This plugin makes no direct requests.
- **AutoCorrect** requests platform keyboard features on focused Slate editors. Choose correction, completion and sentence capitalization separately. Original attributes return on focus transfer or disable. Keyboard and browser support varies. This replaces TestCord's client-wide patches. The Nightcord implementation had a much larger custom correction path.
- **Annoiler** uses `/annoil` to apply individual spoiler markers by Unicode grapheme. TestCord and OpenCord used code units, splitting some emoji.
- **Nyaaa** keeps TestCord's dictionary, phonetics, nickname generator, faces, tildes and stutters. Use `/nyaaa hello cat` or `/nyaaa !name Luna`. The port confines changes to the explicit command and leaves ordinary sends and edits alone. Both formatting commands reject oversized output instead of truncating.
- **Quoter** makes a graphite PNG card from the message menu. Choose a serif or sans face, display name and optional footer. Preview before saving. This independent implementation uses system fonts and a local canvas. Equicord variants also offer avatar fetching, GIF and uploading, which are outside this port. QuoteMessage remains a separate text-only command.

JS-based outgoing text execution, automated game replies and external AI rewriting were excluded. TeX needs an audited local renderer and font packaging.

## Reviewed source anchors

See [pins](../../catalog/pins.json) and [inventory](../../catalog/inventory.json) for repository revisions and alternatives.

- TestCord `src/testcordplugins/annoiler/index.ts` · SHA-256 `e35be7727e32a975bee88e7e8e4c9a858967d021ac7de8bb9cd0abaeff2f44e1`
- TestCord `src/testcordplugins/nyaaa/index.tsx` · SHA-256 `d472970627565dc9b211229138bcc208a4e2c4a6f52873472f8b6f4fda6a4380`
- TestCord `src/testcordplugins/grammarFix/index.ts` · SHA-256 `620b89113fb78bbc5510a6b77323f65a21b3a49c432d26fc4458aff79a3aa4a5`
- TestCord `src/testcordplugins/embeddedURLs/index.ts` · SHA-256 `801f3b50b36ecefc5ca1c86331262eee81fca9fc12fcc6aa794ae1686bed9644`
- Endcord `src/plugins/secretGuard/index.ts` · SHA-256 `bf10f766ff474949a4599f887de42d89de24cb057835030527bd778656016fbe`
- TestCord `src/testcordplugins/vc-autocorrect/index.ts` · SHA-256 `ada4ad91b097acd16fde0c49e044ed9c124e404d87ccbf9e2a748fe243d3a3ce`
- Equicord `src/equicordplugins/quoter/index.tsx` · SHA-256 `0ac483466eafb2e8d56fd477b2390edaa7cd856e7c00d9678922a8953a6428c7`
