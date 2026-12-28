# HexCord 1.1 profiles, media, status and tools

These 34 plugins start disabled. [Source mappings](../../catalog/core11.json) identify the comparison projects. Implementations range from upstream adaptations to independent ports for the pinned host.

## Features

- **ExpandedWidgets** (Illegalcord) Enables setting multiple of the same tags for a game in your profile
- **LazyMessageRender** (TestCord) Keep message actions above neighboring chat rows on hover and focus.
- **HasStrip** (TestCord) Temporarily remove :has() rules from local themes and QuickCSS. Some styling will change.
- **AutoAFK** (nightcord) Switch to invisible after inactivity outside calls. Restore presence on return.
- **BetterActivities** (TestCord) Show activity icons and details in member rows with a configurable display limit.
- **AddNickname** (nightcord) Assign persistent local names from user menus and show them beside messages and members.
- **ProfileVisibility** (TestCord) Review and change profile visibility between friends only and friends plus servers.
- **StealthMode** (nightcord) Toggle HexCord chat and message action buttons with Ctrl+Shift+H.
- **PerformanceBoost** (OpenCord) Switch to compact low-motion chat during games or manually from the toolbox.
- **NewPluginsManager** (evencord) See newly installed plugins and settings since the last acknowledged snapshot.
- **KittycordDoctor** (Kittycord) Check for inactive plugins, missing dependencies and restarts. Retry individual failed starts.
- **ShareClientConfig** (Illegalcord) Export a JSON snapshot of cosmetic controls and preview individual changes before importing.
- **ClientDiagnostics** (nightcord) Measure renderer stalls, JavaScript heap and frame timing over a rolling one-minute window.
- **HtmlViewer** (TestCord) Read formatted HTML attachments without scripts, external resources or active links.
- **PdfViewer** (OpenCord) Open PDF attachments up to 16 MiB inline with the built-in viewer where supported.
- **Zip** (OpenCord) Search ZIP attachment directories and inspect entry sizes without extracting files.
- **MetadataScanner** (OpenCord) Inspect JPEG, WebP and PNG metadata markers locally and export a flattened PNG copy.
- **UncompressedImages** (nightcord) Inspect the original Discord image at full resolution without proxy resizing or re-encoding.
- **BetterImageEditor** (Esharq) Crop and rotate an attached image, compare recent edits and save the selected PNG.
- **FastPFP** (TestCord) Preview an attached image and confirm a Discord avatar or banner update.
- **AutoZipper** (Argon) Zip selected file types dropped into the composer before Discord shows the upload prompt.
- **SongLink** (Endcord) Open a track on another service through Songlink. The link is shared only on click.
- **EasyMusic** (TestCord) Play an ordered local playlist with previous, next and repeat controls from the toolbox.
- **ToastNotifications** (Equicord) Display a stack of clickable alerts for selected channels, mentions, friends and direct messages.
- **NotificationSounds** (TestCord) Add local sound cues for messages, replies and mentions with per-category controls.
- **AntiDMAll** (nightcord) Flag links from unfamiliar DM senders, silence local alerts and review recent matches.
- **ConsoleWatcher** (OpenCord) Review local console warning and error frequencies by source without keeping message text.
- **RPCEditor** (Endcord) Customize the name, details and state of local activities by application ID.
- **RPCStats** (nightcord) Publish your sent message count as Discord activity with a custom title and daily or session totals.
- **SpotifyStatus** (Kittycord) Show the current non-local Spotify track as a configurable listening activity while playing.
- **TextScreenshot** (OpenCord) Render text with your display name and avatar as a PNG card and open the upload preview with /txtss.
- **SaveProfile** (nightcord) Save local display name and bio snapshots and confirm individual field restores.
- **GifCollections** (OpenCord) Organize GIF attachments into named local collections and return to the original message.
- **KittycordWrapped** (Kittycord) Build an annual activity card from your own local message counts and save a PNG.

## Limits and interactions

The attachment tools fetch on demand from Discord attachment hosts and skip marked spoilers. They reject redirects and size mismatches. ZIP inspection reads directory records only. HTML uses a restricted formatting subset. PDF support depends on the client viewer. Image edits flatten animation. FastPFP requires confirmation and existing account permissions. AutoZipper handles a single unambiguous main composer and at most 16 million input bytes per drop. Review the upload prompt before sending.

AutoAFK yields to a timed status command and takes precedence over quiet hours and voice rules. Manual status changes cancel restoration. SpotifyStatus depends on SpotifyControls. RPCStats publishes counts when enabled. ConsoleWatcher aggregates local counts. ClientDiagnostics measures the renderer only.

HasStrip targets QuickCSS and accessible local theme rules, including local imports. Removing a selector can affect the theme layout. Turning the plugin off attempts to restore rules in reverse removal order. LazyMessageRender follows TestCord's action stacking fix. It does not virtualize chat history. NewPluginsManager compares acknowledged settings definitions from the pinned host. ShareClientConfig handles a limited selection of cosmetic settings.
