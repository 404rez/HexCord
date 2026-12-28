// HexCord adaptation of Equicord · src/equicordplugins/statusPresets/index.tsx
/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2022 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { definePluginSettings } from "@api/Settings";
import { isPluginEnabled } from "@api/PluginManager";
import { getUserSetting } from "@api/UserSettings";
import { Button } from "@components/Button";
import definePlugin, { OptionType } from "@utils/types";
import { showToast, UserStore } from "@webpack/common";

interface Preset { text: string; emojiName: string; emojiId: string; }
const settings = definePluginSettings({
    minutes: { type: OptionType.NUMBER, default: 0, description: "Clear applied status after this many minutes (0 keeps it indefinitely)",
        isValid: n => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 10080 },
    entries: { type: OptionType.CUSTOM, default: {} as Record<string, Preset[]> }
});
function Panel() {
    const id = UserStore.getCurrentUser()?.id;
    const { entries, minutes } = settings.use(["entries", "minutes"]);
    if (!id || !isPluginEnabled("StatusPresets")) return <p>Enable StatusPresets to save and apply custom statuses.</p>;
    const rows = entries[id] ?? [];
    const update = (items: Preset[]) => {
        if (UserStore.getCurrentUser()?.id === id) settings.store.entries = { ...settings.store.entries, [id]: items };
    };
    function remember() {
        const value = getUserSetting("status", "customStatus")?.getSetting();
        if (!value?.text && !value?.emojiName) return showToast({ text: "Set a custom status first." });
        const item = { text: value.text ?? "", emojiName: value.emojiName ?? "", emojiId: value.emojiId ?? "0" };
        update([item, ...rows.filter(p => p.text !== item.text || p.emojiName !== item.emojiName || p.emojiId !== item.emojiId)].slice(0, 40));
    }
    async function apply(item: Preset) {
        const setting = getUserSetting("status", "customStatus");
        if (!setting || UserStore.getCurrentUser()?.id !== id) return;
        try {
            await setting.updateSetting({ ...item, createdAtMs: String(Date.now()), expiresAtMs: minutes ? String(Date.now() + minutes * 60000) : "0" });
            showToast({ text: "Custom status updated." });
        } catch { showToast({ text: "Could not apply this status.", variant: "critical" }); }
    }
    return <div>
        <Button onClick={remember}>Remember current custom status</Button>
        {rows.map((item, index) => <div key={index} style={{ display: "flex", gap: 8, marginTop: 8, alignItems: "center" }}>
            <span style={{ flex: 1, overflowWrap: "anywhere" }}>{item.emojiName} {item.text}</span>
            <Button onClick={() => apply(item)}>Apply</Button>
            <Button onClick={() => update(rows.filter((_, i) => i !== index))}>Remove</Button>
        </div>)}
    </div>;
}
export default definePlugin({
    name: "StatusPresets",
    description: "Save up to 40 custom statuses per account and reapply them in plugin settings.",
    authors: [{ name: "iamme", id: 0n }],
    dependencies: ["UserSettingsAPI"],
    settings,
    settingsAboutComponent: Panel
});
