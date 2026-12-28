/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord EquiTweaks.
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
const toggle = (description: string, value = false) => ({ type: OptionType.BOOLEAN as const, description, default: value, restartNeeded: true });
const settings = definePluginSettings({
    noMirror: toggle("Do not mirror your camera in the focused call view", true),
    icons: toggle("Show role icons in compact mode"),
    downloads: toggle("Restore the download button on attachments"),
    sounds: toggle("Use classic sounds during seasonal events")
});

export default definePlugin({
    name: "EquiTweaks",
    description: "Choose camera mirroring, compact role icons, file download buttons and classic notification sounds independently.",
    authors: [{ name: "thororen, nyx, Naibuu, keircn, SerStars, mart, omaw, Samwich, AutumnVN, auggeeo, secp192k1, tie, itzmeshadow999, luqenov and lethied", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    patches: [
        {
            find: ".STATUS_WARNING_BACKGROUND})})",
            predicate: () => settings.store.noMirror,
            replacement: { match: /mirror:\i/, replace: "mirror:!1" }
        },
        {
            find: "#{intl::GUILD_COMMUNICATION_DISABLED_ICON_TOOLTIP_BODY}",
            predicate: () => settings.store.icons,
            replacement: { match: /(?<=\}\):null\].{0,150}\?2:)0(?=\})/, replace: "1" }
        },
        {
            find: '"VISUAL_PLACEHOLDER":',
            predicate: () => settings.store.downloads,
            replacement: { match: /(\.downloadUrl,showDownload:)\i/, replace: "$1!0" }
        },
        {
            find: 'persistKey="SoundpackStore"',
            predicate: () => settings.store.sounds,
            replacement: { match: /(?<=getSoundpack\(\)\{return )\i\.soundpack/, replace: '"classic"' }
        }
    ]
});
