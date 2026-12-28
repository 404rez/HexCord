# HexCord 1.5 chat and privacy

The [four additions](../../catalog/chat15.json) default to off. Open them from plugin settings or the toolbox. The [review](../../catalog/chat15.review.json) accounts for seven merged features, two existing overlaps and three remaining dependencies. No plugin here posts automatically.

## New controls

- **IGP** encrypts and opens armored OpenPGP text on Windows. Set up a trusted recipient in your local GnuPG keyring first. Type their full 40-digit hexadecimal fingerprint, verify it separately, enter text and approve the native prompt. Copy the armored result manually. A message menu also accepts complete armored messages. Decryption displays plaintext in the renderer and does not verify sender identity. GnuPG handles private keys and any passphrase prompt. HexCord checks the standard Program Files GnuPG folders and then Git for Windows' bundled GnuPG. Use the same keyring as the first installed tool. Agent prompts, key generation, key import, signing and trust management remain outside the plugin.
- **SecureZipper** packs one file up to 8 MiB using Windows 7-Zip at C:\Program Files\7-Zip\7z.exe. Select a file with a simple name starting with a letter, digit or underscore. Provide a separate password of 12 to 128 printable ASCII characters excluding spaces. Header encryption hides the original filename. The password travels via standard input. A temporary plaintext copy is removed after packing, although an abnormal process exit can leave a file in temporary storage. Review the encrypted archive in Discord's normal uploader. Your account upload limits still apply.
- **InvisibleChat** uses the existing EncryptedMessage Web Crypto implementation inside a HexCord-specific zero-width text format. Enter ordinary cover text, a short note and a separate passphrase. Review the resulting draft before sending. Use the message menu to reveal a received note. Other forks' StegCloak formats are incompatible. Filtering, editing and message length limits can prevent delivery. This does not verify sender identity.
- **QxChat** opens the archived project's external QxChat web app in a temporary sandboxed desktop window. The separate service can see your IP address and any data entered there. Never enter Discord credentials. Downloads, popups and device requests are denied. Closing, reloading the parent or disabling discards the temporary local session. Availability, service encryption and retention are unverified.

## Existing plugins improved

| Existing plugin | Combined feature |
|---|---|
| Bookmarks | Hide previews and reveal one saved entry at a time for the current panel session. |
| GrammarFix | Expanded contraction handling respects the existing exception list. |
| MessageScheduler | Enter an explicit local date and time as YYYY-MM-DD HH:MM, within seven days. |
| RepeatMessage | Reuse as reply draft from the context menu without holding Shift. |
| AutoResponder | Restrict suggestions to selected contact IDs and configure up to eight manual preset drafts. |
| VaporwaveText | Optional automatic fullwidth conversion and channel allow list. Slash commands, URLs and marked-up text are skipped. |
| Personify | Playful rewrites use the intensity setting to guide tone. Trailing tildes are optional. |

## Checks

Run node tests/chat15.test.mjs with the staged directory as its argument. It covers Web Crypto round trips, incorrect passphrases, temporary session boundaries, native input validation, mocked permission decisions, process argument separation and composer lifecycle. Separate local checks on synthetic fixtures exercised 7-Zip 26 archive creation and testing and GnuPG 2.4.9 encryption and decryption using a disposable keyring. Discord Canary, provider connectivity and live file upload remain unverified.
