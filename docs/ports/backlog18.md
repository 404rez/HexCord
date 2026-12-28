# HexCord 1.8 catalog adaptations

Three optional adaptations of previously excluded groups. All start disabled. Each uses the pinned client's APIs and contains newly written code. The upstream GPL notices and author credits are in the plugin files.

| Group | How to use | Differences from the archives |
| --- | --- | --- |
| StickyMessages | Right-click the composer and choose **Edit sticky message**. Keep a message in the composer, then click its preview to edit, remove or insert a draft. | The preview is device-local and keyed by account and channel. OpenCord and TestCord use automatic posting and deletion. This version never posts. The preview requires the chat bar button to be visible. |
| UwULock | Right-click a user and choose **UwU preview**, then **Everywhere** or **In this server**. Toggle languages in settings. | Shows a separate labeled reading of eligible plain text. Skips code, spoilers, HTTP links and mentions. TestCord's webhook replacement and message deletion are omitted. |
| AutoBump | Right-click a server text channel and select **DISBOARD reminders** to watch successful bumps. Adjust the confirmation phrase for your language. Start the timer manually for private confirmations or cancel it from the same menu. | Uses the two-hour cooldown and DISBOARD application ID from Kernixcord, OpenCord and TestCord. A new success resets that channel's timer. Clicking the notification opens the channel for manual review. Pending timers end on logout, disable or exit. No commands run automatically. |

The original access bypasses, account automation and impersonation features remain excluded. See [specific review decisions](../../catalog/backlog18.review.json) and [remaining catalog](../../catalog/backlog.csv).

Run `node tests/backlog18.test.mjs <staged-root>` for mocked menu interactions, transformations, account isolation, timer replacement, notification navigation and cleanup. Live Canary verification is pending.
