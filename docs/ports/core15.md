# HexCord 1.5 core tools

All [six additions](../../catalog/core15.json) start off. Two provide shared services. Search the plugin library for their names or select Show API plugins for the shared controls.

- **GuildPluginsFramework** applies selected managed styles when you view a server. Open the server before configuring the plugin. Rules are local to the account and server. Global switches take precedence. Switching to DMs or disabling releases temporary styles. Plugins with their own startup logic, patches or settings are ineligible.
- **ArgonCoreAPI** provides reusable event and listener cleanup for the framework and orchestrator. Inspect a plugin by exact name and refresh the resource count in settings.
- **OrchestratorAPI** groups repeated roster refreshes for StaffDetector and OrbolayBridge within 80 ms. Separately, it can pause a failing menu callback after three consecutive errors in that menu. Known hook patterns are excluded. Use Retry paused callbacks to clear the counters. Both options are independent.
- **ResourceManager** prunes generated AppleEmojis cache entries after a configurable age. Automatic cleanup runs every five minutes. Include MessageTranslate explicitly if removing displayed translations is acceptable. Clearing does not touch settings, messages or theme files.
- **NightcordHelper** escapes leading Markdown bullets outside fenced blocks before sending. Two optional patches hide member activity suggestions or display your own presence buttons. Changes to these patches require a restart and depend on Discord's current code.
- **FloeP2PService** requires an independently installed Floe CLI at C:\Program Files\Floe\floe.exe or /usr/local/bin/floe. Choose a file or entire folder, confirm the native prompt and share the transfer code privately. Anyone with the code may download that selection. Cancel from the panel. Transfers end after an hour at most. Receiving and installing Floe are outside this adapter. Automated tests use a simulated process.

## Combined features

- CustomDNS includes Base, Extended, Family and All Mullvad profiles. The resolver applies across the Electron app. Per-domain exceptions are unavailable.
- PluginManager offers favorite filtering and searchable toolbox actions from running plugins. The same favorites appear in the plugin library.
- ExporterEnhanced adds JSON and escaped HTML for selected loaded messages. MessageTranslate accepts additional author IDs for an explicitly selected conversation.
- StreamProof can follow your own stream as well as Streamer Mode. The blur is a visual aid and cannot guarantee capture privacy. PrivacyCurtain supports a custom cover color and caption.
- PrivateSearchBrowser adds provider choices and a server list shortcut. The search provider receives the query.

See the [review decisions](../../catalog/core15.review.json) for the corresponding source groups and remaining differences.
