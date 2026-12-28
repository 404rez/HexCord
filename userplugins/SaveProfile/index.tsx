// HexCord adaptation of nightcord · src/nightcordplugins/SaveProfile/index.tsx
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { RestAPI, showToast, UserProfileStore, UserStore, useState } from "@webpack/common";
interface Backup { name: string | null; bio: string; created: number; }
const settings = definePluginSettings({
    rows: { type: OptionType.CUSTOM, default: {} as Record<string, Backup[]> }
});
function Panel() {
    const owner = UserStore.getCurrentUser()?.id;
    const { rows } = settings.use(["rows"]);
    const [confirm, select] = useState("");
    const [busy, set] = useState(false);
    if (!owner || !isPluginEnabled("SaveProfile")) return <p>Enable to manage local profile snapshots.</p>;
    const list = rows[owner] ?? [];
    function update(items: Backup[]) {
        if (owner && owner === UserStore.getCurrentUser()?.id) settings.store.rows = { ...settings.store.rows, [owner]: items };
    }
    function capture() {
        const profile = UserProfileStore.getUserProfile(owner);
        if (!profile) return showToast({ text: "Open your profile to load its details first." });
        update([{ name: UserStore.getCurrentUser().globalName ?? null, bio: profile.bio ?? "", created: Date.now() }, ...list].slice(0,20));
    }
    async function apply(b: Backup, field: "name" | "bio") {
        if (owner !== UserStore.getCurrentUser()?.id || busy) return;
        const id = b.created + field;
        if (confirm !== id) return select(id);
        set(true);
        try {
            if (field === "name") await RestAPI.patch({ url: "/users/@me", body: { global_name: b.name } });
            else await RestAPI.patch({ url: "/users/@me/profile", body: { bio: b.bio } });
            showToast({ text: "Profile field restored." });
        } catch { showToast({ text: "Discord declined the profile change.", variant: "critical" }); }
        finally { select(""); set(false); }
    }
    return <div><Button onClick={capture}>Save current profile</Button>
        {list.map((b,i) => <details key={b.created}>
            <summary>{b.name || "Default name"} · {new Date(b.created).toLocaleString()}</summary>
            <p>{b.bio || "Empty bio"}</p>
            {(["name","bio"] as const).map(field => <Button key={field} disabled={busy} onClick={() => apply(b, field)}>
                {confirm === b.created + field ? "Confirm replacing " : "Restore "}{field}</Button>)}
            <Button onClick={() => update(list.filter((_, n) => n !== i))}>Delete backup</Button>
        </details>)}
    </div>;
}

export default definePlugin({
    name: "SaveProfile",
    description: "Save local display name and bio snapshots and confirm individual field restores.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    settingsAboutComponent: Panel
});
