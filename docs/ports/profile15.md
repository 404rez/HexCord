# HexCord 1.5 profile and account tools

Four [optional plugins](../../catalog/profile15.json) start disabled. The [remaining review](../../catalog/profile15.review.json) covers two unavailable groups and 16 overlaps. Local testing uses synthetic account state and simulated service responses.

## New plugins

- **DsaWarnings** combines the warning view with KittyTweaks' Account Standing shortcut. Open that panel to populate Discord's SafetyHubStore. The plugin shows your own cached standing, classification IDs and the eligibility flags reported by Discord. After the first snapshot it can notify you of changes. Streamer mode hides details and suppresses notifications. It does not retrieve records about other users or perform appeals.
- **UsageStats** records plugin activations and samples focused time once per minute. Counts cover all accounts on the local client, grouped by UTC day and HexCord version. The newest 90 records stay in DataStore until cleared. No external telemetry or installation identifier is used.
- **KittyDeko** offers three original frames with a configurable tint. Choose a motif in settings. Members and profile avatars use a local SVG on matching wrappers, with optional outline rings in chat. The design requires an uploaded avatar and depends on Discord's current selectors. It never uses paid assets or changes your account.
- **SupportKittycord** lists supporter perks and offers a one-time check of your own status. Confirmation sends your Discord ID to the archived Kittycord service. The service receives normal network metadata and may be unavailable. Desktop domain grants persist separately and can require a restart. No payment, purchase, or perk activation occurs.

## Combined controls

- **CustomUserColors** has a second hex color for the Gradient action in user menus. **CustomBadges** accepts up to five extra local symbols with short labels, for example `✦=Star|☕=Coffee`.
- **NotifyUserChanges** can suppress changes between online, idle and Do Not Disturb, and distinguish voice joins, moves and departures. **LastOnline** adds relative offline time to the menu of a friend whose departure was observed in the current session.
- **AutoNickname** can use your normal profile name on one server and reset later nickname changes. This opt-in action changes your nickname on Discord and still observes the hourly limit. Stop restoring to relinquish control. **StatusCycler** optionally extracts a leading Unicode emoji as a status icon while retaining its normal phrase timing.

Run `node tests/profile15.test.mjs <staging-directory>` to check the fixtures. Live account standing, service responses, Discord rendering and account updates require Canary verification.
