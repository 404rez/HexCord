// HexCord port of Equicord / src/equicordplugins/profileSets/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { RestAPI, TextInput, UserProfileStore, UserStore, showToast, useState, useStateFromStores } from "@webpack/common";

interface Preset { label: string; bio: string; pronouns: string; }
const settings = definePluginSettings({
    presets: { type: OptionType.CUSTOM, default: {} as Record<string, Preset[]> }
});
export function upsert(rows: Preset[], draft: Preset) {
    const label = draft.label.trim().slice(0, 40);
    if (!label || draft.pronouns.length > 40 || draft.bio.length > 190) return rows;
    return [{ ...draft, label }, ...rows.filter(p => p.label !== label)];
}
function Editor({ me }: { me: string; }) {
    const { presets } = settings.use(["presets"]);
    const rows = presets[me] ?? [];
    const [label, name] = useState("");
    const [bio, edit] = useState("");
    const [pronouns, change] = useState("");
    const [confirm, choose] = useState<string>();
    const [busy, lock] = useState(false);
    function save(next: Preset[]) { if (me === UserStore.getCurrentUser()?.id) settings.store.presets = { ...settings.store.presets, [me]: next }; }
    async function apply(row: Preset) {
        if (busy || me !== UserStore.getCurrentUser()?.id || !isPluginEnabled("ProfileSets")) return;
        if (JSON.stringify(row) !== confirm) return choose(JSON.stringify(row));
        lock(true);
        try {
            await RestAPI.patch({ url: "/users/@me/profile", body: { bio: row.bio, pronouns: row.pronouns } });
            showToast({ text: "Profile preset applied." });
        } catch { showToast({ text: "Discord declined the profile change.", variant: "critical" }); }
        finally { choose(undefined); lock(false); }
    }
    return <div style={{ display: "grid", gap: 8 }}>
        <TextInput label="Preset name" value={label} maxLength={40} onChange={name}/>
        <TextInput label="Pronouns" value={pronouns} maxLength={40} onChange={change}/>
        <textarea aria-label="Bio" placeholder="Bio" rows={5} value={bio} maxLength={190} onChange={e => edit(e.target.value)}/>
        <Button variant="secondary" onClick={() => {
            const profile = UserProfileStore.getUserProfile(me);
            if (!profile) return showToast({ text: "Open your profile to load its details." });
            edit(profile.bio ?? ""); change(profile.pronouns ?? "");
        }}>Read current profile</Button>
        <Button disabled={!label.trim() || bio.length > 190 || pronouns.length > 40}
            onClick={() => save(upsert(rows, { label, bio, pronouns }))}>Save or replace named preset</Button>
        {rows.map(p => <details key={p.label}>
            <summary>{p.label}</summary>
            <p>{p.pronouns || "No pronouns"}</p><p style={{ whiteSpace: "pre-wrap" }}>{p.bio || "Empty bio"}</p>
            <Button variant="secondary" onClick={() => { name(p.label); edit(p.bio); change(p.pronouns); }}>Edit</Button>
            <Button disabled={busy} onClick={() => apply(p)}>{confirm === JSON.stringify(p) ? "Confirm replacing both fields" : "Apply"}</Button>
            <Button variant="secondary" onClick={() => save(rows.filter(r => r.label !== p.label))}>Delete</Button>
        </details>)}
    </div>;
}
function Panel() {
    const me = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
    return me && isPluginEnabled("ProfileSets") ? <Editor key={me} me={me}/> : <p>Enable to apply presets.</p>;
}

export default definePlugin({
    name: "ProfileSets",
    description: "Create named bio and pronoun presets, edit them locally and confirm a combined profile update.",
    authors: [{ name: "omaw and justjxke", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings, settingsAboutComponent: Panel
});
