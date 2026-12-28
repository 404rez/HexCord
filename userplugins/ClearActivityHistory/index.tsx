// HexCord port of nightcord / src/nightcordplugins/clearActivityHistory/index.tsx
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { FluxDispatcher, RestAPI, UserStore, showToast, useState, useStateFromStores } from "@webpack/common";

interface Activity { id: string; application?: { name?: string; }; name?: string; }
export function endpoint(id: string) {
    if (!/^[\w:-]{1,120}$/.test(id)) throw Error("Invalid activity");
    return "/content-inventory/users/@me/outbox/entries/id/" + encodeURIComponent(id) + "/history";
}
function Viewer({ me }: { me: string; }) {
    const [rows, set] = useState<Activity[]>();
    const [pending, confirm] = useState("");
    const [busy, lock] = useState(false);
    const valid = () => isPluginEnabled("ClearActivityHistory") && me === UserStore.getCurrentUser()?.id;
    async function action(entry?: Activity) {
        if (!valid() || busy) return;
        if (entry && pending !== entry.id) return confirm(entry.id);
        lock(true);
        try {
            if (entry) {
                await RestAPI.del({ url: endpoint(entry.id) });
                if (!valid()) return;
                set(rows?.filter(row => row.id !== entry.id));
                FluxDispatcher.dispatch({ type: "CONTENT_INVENTORY_DELETE_OUTBOX_ENTRY_SUCCESS", userId: me, entry });
            } else {
                const { body } = await RestAPI.get({ url: "/content-inventory/users/" + me + "/outbox" });
                if (!Array.isArray(body?.entries)) throw Error("Activity unavailable");
                if (valid()) set(body.entries.filter((r: Activity) => typeof r?.id === "string"));
            }
        } catch { showToast({ text: "Activity history request failed.", variant: "critical" }); }
        finally { confirm(""); lock(false); }
    }
    return <div>
        <Button disabled={busy} onClick={() => action()}>Load activity history</Button>
        {rows?.length === 0 && <p>No activities found.</p>}
        {rows?.map(row => <div key={row.id} style={{ marginBlock: 8 }}>
            {row.application?.name ?? row.name ?? row.id}
            <Button disabled={busy} variant="secondary" onClick={() => action(row)}>
                {pending === row.id ? "Confirm permanent removal" : "Remove history"}
            </Button>
        </div>)}
    </div>;
}
function Panel() {
    const me = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
    return me && isPluginEnabled("ClearActivityHistory") ? <Viewer key={me} me={me}/> : <p>Enable to read your activity history.</p>;
}

export default definePlugin({
    name: "ClearActivityHistory",
    description: "Load your activity history on demand and confirm removal of individual activity entries.",
    authors: [{ name: "Nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy"],
    settingsAboutComponent: Panel
});
