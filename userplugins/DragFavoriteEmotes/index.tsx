// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Argon / DragFavoriteEmotes by PWall. Copyright 2024–2026 Vendicated and contributors.
import definePlugin from "@utils/types";
import { showToast, UserSettingsActionCreators, useState } from "@webpack/common";

function read(): string[] {
    return [...(UserSettingsActionCreators.FrecencyUserSettingsActionCreators.getCurrentValue()?.favoriteEmojis?.emojis ?? [])];
}

function Editor() {
    const [order, setOrder] = useState(read);
    const [source, setSource] = useState("");
    const [busy, setBusy] = useState(false);
    async function move(from: string, to: string) {
        if (busy || !from || !to || from === to) return;
        setBusy(true);
        try {
            await UserSettingsActionCreators.FrecencyUserSettingsActionCreators.updateAsync("favoriteEmojis", (data: { emojis: string[]; }) => {
                const a = data.emojis.indexOf(from), b = data.emojis.indexOf(to);
                if (a < 0 || b < 0 || a === b) return false;
                data.emojis.splice(a, 1);
                data.emojis.splice(b, 0, from);
            }, 0);
            setOrder(read());
        } catch { showToast({ text: "Could not reorder favorites.", variant: "critical" }); }
        finally { setBusy(false); setSource(""); }
    }
    return <div style={{ maxHeight: 320, overflowY: "auto", color: "var(--text-normal)" }}>
        {order.length === 0 && "Favorite an emoji to arrange it here."}
        {order.map((id, i) => <div key={id} draggable={!busy} style={{ display: "flex", gap: 12, alignItems: "center", padding: 5, cursor: "grab" }}
            onDragStart={() => setSource(id)} onDragEnd={() => setSource("")}
            onDragOver={e => { if (source) e.preventDefault(); }}
            onDrop={e => { e.preventDefault(); move(source, id); }}>
            <span style={{ flex: 1 }}>{/^\d+$/.test(id) ? <img height={26} alt={id} draggable={false} src={"https://cdn.discordapp.com/emojis/" + id + ".png"} /> : id}</span>
            <button style={{ color: "inherit" }} disabled={busy || !i} aria-label={"Move " + id + " up"} onClick={() => move(id, order[i - 1])}>↑</button>
            <button style={{ color: "inherit" }} disabled={busy || i === order.length - 1} aria-label={"Move " + id + " down"} onClick={() => move(id, order[i + 1])}>↓</button>
        </div>)}
    </div>;
}

export default definePlugin({
    name: "DragFavoriteEmotes",
    description: "Reorder favorite emoji from settings by dragging them or using arrow buttons.",
    authors: [{ name: "PWall", id: 0n }],
    tags: ["Emotes", "Utility"],
    settingsAboutComponent: Editor
});
