# Composer plugins in HexCord 0.8

These five optional plugins share one Vencord MessageEventsAPI pre-send listener. They affect new sends, including ones produced by other tools that pass through that API. They do not inspect received messages, edit history or make network requests. Other extensions can modify content outside this listener. Always check the channel and recipient.

1. **Abbreviation** expands configured words once. For example, enter `brb=be right back|omw=on my way`. Matching can be case-sensitive. Common URL, email, code and custom emoji forms are preserved. The optional toast shows a count only.
2. **Signature** adds a single line when configured, initially in servers only. Use `-#` for subtext or leave the prefix empty. A pen button pauses or resumes signing. Existing suffixes and signatures exceeding the account length limit are skipped. Expansion values and signatures containing Discord mention syntax are skipped.
3. **ProfanityFilter** removes whole words or phrases from the resulting text, including signatures. It also checks code and links, so review rules before using it with structured text. An emptied message is cancelled unless the duck replacement is on. Attachment-only sends stay unchanged.
4. **CustomSendWarnings** checks the resulting text. Use `draft=Ready to publish?|confidential=Check the audience` to configure multiple literal rules. Matching warning messages appear together. Native Discord warnings remain enabled.
5. **FirstMessageGuard** asks once per channel visit, combining its prompt with any matching custom warnings. It remembers approval of the send attempt, even if a later listener cancels it. Closing the prompt, changing channels or disabling an active composer plugin cancels a pending attempt.

## Source decisions

The pinned archives and exact entry hashes are indexed by lowercase plugin name in [inventory.json](../../catalog/inventory.json). These are GPL adaptations. No fork installation scripts or additional binaries were needed.

| Group | Code reviewed and integration choices |
| --- | --- |
| Abbreviation | TestCord x2b and OpenCord support dictionaries and notifications. Nightcord adds storage and match modes. Kept single-pass dictionary lookup and case controls, with no logging of replacements or global keyboard shortcuts. This provides a ready-made word dictionary, distinct from TextReplace's arbitrary substitution rules. |
| Signature | Equicord's composer toggle and configurable prefix complement Kittycord's length guard and subtext. Reviewed other forks for author, settings and dependency differences. Kept the composer control and omitted redundant command and menu toggles. Credit to Ven, Rini, ImBanana, KrystalSkull, Kittycord and contributors. |
| ProfanityFilter | EvenCord's SirPhantom89 and Nepotaku, Esharq and TestCord variants. Used Unicode word boundaries and explicit cancellation to avoid sending removed text when filtering empties the message. No global keyboard listener. |
| CustomSendWarnings | TestCord's RoScripter999. Kept multi-rule confirmation, using literal comparisons to avoid unbounded user-supplied regular expressions. Excluded suppression patches for Discord's own safety checks. |
| FirstMessageGuard | TestCord d12w's plugin and visitState helper. Replaced its fork modal import with the pinned Vencord component. Dismissal cancels and stale approvals cannot release a later send. |

DoubleClickEdit duplicates MessageClickActions. TalkInReverse and AutoVaporwave overlap existing formatters. BlockKeywords would change incoming message and read-state stores, requiring separate compatibility testing. CtrlEnterSave targets a settings notice patch. LongMsgTxt modifies native length checks and clears the draft before upload. These candidates are outside this batch.

Run `node tests/messaging.test.mjs ../hexcord-host` after staging. Tests exercise the actual plugin code with simulated Vencord stores and modal callbacks. Live Canary confirmation, including the native prompt and chat bar, is still needed.
