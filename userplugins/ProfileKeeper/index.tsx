/*
 * Esharq, a Discord client mod
 * Copyright (c) 2026 LOSTSTR
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Esharq ProfileKeeper by LOSTSTR. Local archive only.
import { get, update } from "@api/DataStore";
import { Button } from "@components/Button";
import definePlugin from "@utils/types";
import { saveFile } from "@utils/web";
import { UserProfileStore, UserStore, useEffect, useRef, useState, useStateFromStores } from "@webpack/common";

type Snapshot = {
    time: number;
    colors: string[];
    decoration?: string;
    nameplate?: string;
    effect?: string;
    banner?: Blob;
    avatar?: Blob;
};
const owner = () => UserStore.getCurrentUser()?.id ?? "";
const key = (id: string) => "hc-profile-keeper-" + id;
let running = false;
const pending = new Set<AbortController>();
function cancel() {
    for (const operation of pending) operation.abort();
    pending.clear();
}

export function palette(values?: number[]) {
    return (values ?? []).slice(0, 2).filter(v => Number.isInteger(v) && v >= 0 && v <= 0xffffff)
        .map(v => "#" + v.toString(16).padStart(6, "0"));
}

async function image(kind: "avatars" | "banners", id: string, hash: string | null | undefined, signal: AbortSignal) {
    if (!hash) return;
    if (!/^\d{1,22}$/.test(id) || !/^(a_)?[0-9a-f]{32}$/i.test(hash)) throw Error("Invalid image reference.");
    const url = "https://cdn.discordapp.com/" + kind + "/" + id + "/" + hash + ".webp?size=512";
    const res = await fetch(url, { signal, credentials: "omit", redirect: "error", referrerPolicy: "no-referrer" });
    if (!res.ok) throw Error("Discord could not return your profile artwork.");
    const blob = await res.blob();
    if (blob.type !== "image/webp" || !blob.size || blob.size > 2 * 1024 * 1024)
        throw Error("Unexpected image or artwork exceeds 2 MiB.");
    return blob;
}

export async function capture(id: string, signal: AbortSignal): Promise<Snapshot> {
    const me = UserStore.getCurrentUser();
    if (!running || !me || me.id !== id || signal.aborted) throw Error("Profile unavailable.");
    const profile = UserProfileStore.getUserProfile(id);
    if (!profile || (profile.userId && profile.userId !== id)) throw Error("Open your own profile once before saving a look.");
    const row: Snapshot = {
        time: Date.now(),
        colors: palette(profile.themeColors ?? (profile.accentColor != null ? [profile.accentColor] : [])),
        decoration: me.avatarDecorationData?.asset,
        nameplate: me.nameplate?.asset,
        effect: profile.profileEffectId
    };
    row.avatar = await image("avatars", id, me.avatar, signal);
    if (!running || owner() !== id || signal.aborted) throw Error("Account changed.");
    row.banner = await image("banners", id, profile.banner, signal);
    if (!running || owner() !== id || signal.aborted) throw Error("Account changed.");
    return row;
}

function Art({ blob, label }: { blob: Blob; label: string; }) {
    const [url, set] = useState("");
    useEffect(() => {
        const value = URL.createObjectURL(blob);
        set(value);
        return () => URL.revokeObjectURL(value);
    }, [blob]);
    return <div>
        {url && <img alt={"Saved " + label} src={url} style={{ maxWidth: "100%", maxHeight: 128 }}/>}
        <Button onClick={() => {
            if (running) saveFile(new File([blob], label + ".webp", { type: "image/webp" }));
        }}>Export {label}</Button>
    </div>;
}

function Archive({ id }: { id: string; }) {
    const [rows, render] = useState<Snapshot[]>([]);
    const [message, report] = useState("Loading…");
    const [busy, setBusy] = useState(true);
    const ref = useRef<AbortController | null>(null);
    const valid = (operation: AbortController) => running && !operation.signal.aborted && owner() === id;
    useEffect(() => {
        const operation = ref.current = new AbortController();
        pending.add(operation);
        get<Snapshot[]>(key(id)).then(items => {
            if (valid(operation)) { render(items ?? []); report(""); setBusy(false); }
        }).catch(() => { if (valid(operation)) report("Could not load this account’s archive."); });
        return () => { operation.abort(); pending.delete(operation); };
    }, [id]);

    async function change(remove?: number) {
        const operation = ref.current;
        if (busy || !operation || !valid(operation)) return;
        setBusy(true);
        report(remove == null ? "Capturing artwork…" : "Removing…");
        try {
            const added = remove == null ? await capture(id, operation.signal) : undefined;
            if (!valid(operation)) return;
            let next: Snapshot[] = [];
            await update<Snapshot[]>(key(id), (current = []) => {
                if (!valid(operation)) return current;
                if (added && current.length >= 6) throw Error("Remove a saved look before adding another.");
                next = added ? [added, ...current] : current.filter(row => row.time !== remove);
                return next;
            });
            if (valid(operation)) { render(next); report(added ? "Saved on this device." : "Removed."); }
        } catch (e) {
            if (valid(operation)) report(e instanceof Error ? e.message : "Could not update this archive.");
        } finally { if (valid(operation)) setBusy(false); }
    }
    return <>
        <p>Keep up to six looks on this device. Saving requests static artwork from Discord’s CDN. No changes are made to your profile.</p>
        <Button disabled={busy || rows.length >= 6} onClick={() => change()}>Save my current look</Button>
        <p role="status">{message}</p>
        {rows.map(row => <details key={row.time} style={{ overflowWrap: "anywhere" }}>
            <summary>{new Date(row.time).toLocaleString()}</summary>
            {row.banner && <Art label="banner" blob={row.banner}/>}
            {row.avatar && <Art label="avatar" blob={row.avatar}/>}
            <p>{row.colors.map((color, index) => <span key={index} style={{ userSelect: "text", borderBottom: "6px solid " + color, marginRight: 12 }}>{color}</span>)}</p>
            <p>Decoration · {row.decoration ?? "None"}</p>
            <p>Nameplate · {row.nameplate ?? "None"}</p>
            <p>Effect · {row.effect ?? "None"}</p>
            <Button disabled={busy} onClick={() => { if (confirm("Remove this local snapshot?")) void change(row.time); }}>Delete look</Button>
        </details>)}
    </>;
}
function Panel() {
    const id = useStateFromStores([UserStore], owner);
    return running && id ? <Archive key={id} id={id}/> : <p>Enable ProfileKeeper and sign in to manage your local archive.</p>;
}

export default definePlugin({
    name: "ProfileKeeper",
    description: "Archive your own profile artwork, theme palette and cosmetic references locally. Preview saved looks and export images.",
    authors: [{ name: "LOSTSTR", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance", "Utility"],
    settingsAboutComponent: Panel,
    start() { running = true; },
    stop() { running = false; cancel(); },
    flux: { LOGOUT: cancel }
});
