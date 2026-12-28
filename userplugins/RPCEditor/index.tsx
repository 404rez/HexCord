// HexCord adaptation of Endcord · src/plugins/rpcEditor/index.tsx
/*
 * Endcord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { localFilter } from "../../prismdock/filter09";
const settings = definePluginSettings({
    ids: { type: OptionType.STRING, default: "", description: "Application IDs separated by commas" },
    name: { type: OptionType.STRING, default: "", description: "Activity name. Use :name:, :details: or :state: for original values" },
    details: { type: OptionType.STRING, default: "", description: "Details template. Type null to clear" },
    state: { type: OptionType.STRING, default: "", description: "State template. Type null to clear" },
    images: { type: OptionType.BOOLEAN, default: false, description: "Remove activity artwork" },
    time: { type: OptionType.BOOLEAN, default: false, description: "Remove timestamps" }
});
function edit(event: any) {
    const a = event.activity;
    if (event.type !== "LOCAL_ACTIVITY_UPDATE" || !a?.application_id || Object.isFrozen(event)) return;
    const s = settings.store;
    if (!s.ids.split(",").some(id => id.trim() === a.application_id)) return;
    const next = { ...a };
    for (const field of ["name", "details", "state"] as const) {
        const template = s[field].trim();
        if (!template) continue;
        if (template === "null" && field !== "name") delete next[field];
        else next[field] = template.replace(/:(name|details|state):/g, (_, key) => a[key] ?? "").slice(0,128);
    }
    if (s.images) delete next.assets;
    if (s.time) delete next.timestamps;
    event.activity = next;
}

export default definePlugin({
    name: "RPCEditor",
    description: "Customize the name, details and state of local activities by application ID.",
    authors: [{ name: "rootpoi", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    ...localFilter(edit)
});
