# HexCord 1.4 desktop and community tools

The [16 optional plugins](../../catalog/core14.json) start disabled. [Review notes](../../catalog/core14.review.json) cover the other 16 groups in this family. The reference path is recorded in each plugin. Patch plugins need a restart and rely on Discord's current module signatures.

## Desktop tools

- **MultiInstance** opens up to three separately signed-in Discord web windows. Configure labels, then choose Open. These sandboxed sessions have no preload or HexCord plugins. Permissions, downloads and popups are blocked. Closing the window, disabling the plugin or reloading the parent discards session storage. This can prevent login methods requiring an external window.
- **CustomDNS** applies one DNS-over-HTTPS provider across the running Electron process after confirmation. Choose Quad9, DNS.SB, Mullvad, Mullvad Adblock or a trusted HTTPS endpoint. The provider receives DNS queries. Apply outside calls. Reset, disable, logout or reload restores Electron defaults. Earlier custom resolver settings cannot be read back. The OS resolver is unchanged.
- **RamOptimizer** reports total working sets and system memory. Optional pressure checks run once per minute while hidden, with a five-minute cooldown. A one-way preload message asks Chromium to release cached resources. Memory savings vary. No process trimming or forced GC.
- **DiscordCleaner** clears compiled script cache with optional HTTP cache cleanup. Scheduled mode checks every 15 minutes while hidden, at most one cleanup daily. Both maintenance plugins pause during calls and streams. They preserve logs, drafts and login storage.

## Renderer and diagnostics

- **GoofcordSettings** controls paint containment separately for the message list and member list. Turn off either surface if a theme clips floating content.
- **GoofcordSecurity** filters renderer fetch and XHR calls. Entries match exact hostnames and subdomains, with the allow list taking priority. It does not cover native requests, embedded frames or traffic that uses earlier references to the original functions.
- **DisableClicktraps** targets menu click guards. Keyboard focus and modal backdrops stay intact.
- **EquicordHelper** handles unknown stream resolution and frame rate values. An optional patch supplies more GIF menu metadata.
- **MallCordHelper** adjusts modal and switch transitions and optionally hides guild tag prompts.
- **PrettyNotifications** groups desktop message notifications per channel with optional previews and click-through navigation. Calls, interactive actions and unavailable notification permissions fall back to Discord. Inline replies are omitted.
- **TestcordHelper** times synchronous Flux dispatches and displays the busiest event names with subscribed plugins. This does not measure isolated listener costs. Only counts and timing are collected. Disable to clear.

## Community tools

- **KittycordBadges** uses the pinned public roster for developer and helper badges. Roles can become stale.
- **UsesKittycord** manually loads the public Kittycord directory for session profile labels. HexCord never registers your account.
- **KittyInvites** displays searchable public seasonal and all-time invitation rankings. Referral claims and code registration require Kittycord and are omitted.
- **NightcordOfficialDM** provides a separate public timeline inbox with local read tracking. It renders plain text and skips sensitive posts. The feed never impersonates a Discord system account.
- **IllegalcordAnnouncements** reads public GitHub commit headlines on request and links to the project's Telegram and GitHub pages.

External services see ordinary request metadata such as your IP address. Desktop domain grants can persist after disabling a plugin. Availability and responses need live testing. Run `node tests/core14.test.mjs ../cord-review/hex14d` for offline fixtures.
