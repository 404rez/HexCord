# HexCord 0.9 additional media and appearance review

Six optional adaptations use [pinned archive sources](../../catalog/pins.json) and retain GPL-3.0-or-later headers. See [inventory.json](../../catalog/inventory.json) for exact entry hashes. Paths below are relative to each archive's src folder.

| Plugin | Reviewed source | Controls and limits |
| --- | --- | --- |
| AutoThemeSwitcher | TestCord testcordplugins/AutoThemeSwitcher | Enable two local CSS themes and enter their filenames. Follow the system preference or choose the local day and night hours. Both forks rely on theme togglers and optional remote URLs. Here the inactive local import is temporarily suppressed in the main window. The saved theme list is unchanged. Switching the active list manually pauses scheduling if either theme disappears. |
| ThemeStudio | Endcord plugins/themeStudio | Configure chat and sidebar colors, link accent, corners and translucent menus in plugin settings. Export the design as local CSS. This adaptation avoids the fork's custom settings tab. |
| SmoothType | Kittycord moggcordplugins/smoothType | Choose caret width, color, easing and delay. Follows the selection in the chat editor using one scheduled frame per update. Falls back to the native caret when geometry is unavailable. Avoids editing Slate text to measure the selection. |
| FavoriteMedia | TestCord testcordplugins/favoriteMedia | Right-click a message to save individual media attachments. Open the collection from the same menu. Search by filename, select to copy a cached link or return to the message, or remove favorites. Stores the latest 500 filenames and identifiers per account locally. Both fork variants patch Discord's GIF matching. This implementation keeps the collection separate. |
| SaveFavoriteGIFs | Equicord equicordplugins/saveFavoriteGIFs | Export cached HTTPS links in text or JSON from plugin settings. Sort alphabetically if desired. Skips the forks' bulk network verification and toolbox dependency. Export files can contain signed links and should stay private. |
| ToggleVideoBind | Equicord equicordplugins/toggleVideoBind | Ctrl+Alt+V toggles the webcam in a call, outside editable fields. Choose a letter and modifiers or restrict the shortcut to turning video off. Requires a focused window and trusted key event. |

UncompressedImages overlaps FixImagesQuality. FileViewer shares attachment links with external viewing services. Neither was added.

Run `node tests/extras09.test.mjs ../hexcord-host` with Python Playwright and Chromium. Tests run offline against simulated Discord stores with local DOM and keyboard input. They do not operate a real camera, download a user's GIFs or modify installed themes. Live Canary verification remains pending.
