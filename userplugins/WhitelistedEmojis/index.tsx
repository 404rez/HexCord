/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord WhitelistedEmojis.
import definePlugin, { OptionType } from "@utils/types";
import { Menu } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
const settings = definePluginSettings({
    list: { type: OptionType.STRING, default: "", description: "Allowed emoji names separated by commas. An empty list disables filtering." },
    standard: { type: OptionType.BOOLEAN, default: false, description: "Restrict standard emoji" },
    custom: { type: OptionType.BOOLEAN, default: true, description: "Restrict custom emoji" }
});
function names() { return new Set(settings.store.list.split(",").map(n => n.trim().replace(/^:|:$/g, "")).filter(Boolean)); }

export default definePlugin({
    name: "WhitelistedEmojis",
    description: "Filter emoji autocomplete to selected emoji names. Right-click emoji in the picker to update the list.",
    authors: [{ name: "creations", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Emotes"],
    settings,
    contextMenus: { "expression-picker"(children, { target }) {
        const el = target?.closest?.('[data-type="emoji"]');
        const name = el?.dataset.name;
        if (!name) return;
        children.push(<Menu.MenuCheckboxItem id="hc-emoji" label="Allow in autocomplete" checked={names().has(name)}
            action={() => {
                const list = names();
                if (list.has(name)) list.delete(name); else list.add(name);
                settings.store.list = [...list].join(", ");
            }}/>);
    } },
    patches: [{
        find: "queryEmojiResults({query:",
        replacement: {
            match: /\{emojis:\{unlocked:(\i)\}\}=\i\.\i\.queryEmojiResults\(\{.{0,200}\}\);/,
            replace: "$&$1=$self.filterEmojis($1);"
        }
    }],
    filterEmojis<T extends { uniqueName?: string; name: string; }>(items: T[]) {
        const allowed = names();
        if (!allowed.size || !Array.isArray(items)) return items;
        return items.filter(e => e.uniqueName ? !settings.store.standard || allowed.has(e.uniqueName)
            : !settings.store.custom || allowed.has(e.name));
    }
});
