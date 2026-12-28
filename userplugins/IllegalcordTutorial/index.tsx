// HexCord port of Illegalcord / src/illegalcordplugins/IllegalcordTutorial/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { Modal, SettingsRouter, closeModal, openModal, useState } from "@webpack/common";

const key = "hc-guided-tour";
const settings = definePluginSettings({
    seen: { type: OptionType.CUSTOM, default: false }
});
export const steps = [
    ["Explore plugins", "Search by name or command. Select several tags to narrow the results. The source catalog also lists projects that cannot run here.", "plugins"],
    ["Choose what runs", "Use a card switch to enable a plugin. Open its gear for settings. If Discord asks for a restart, wait until your call is over.", "plugins"],
    ["Adjust appearance", "Open Library and chat controls for accents or compact view. The Themes page manages your CSS themes.", "themes"],
    ["Keep a backup", "Save your setup before major changes. Treat the exported file as private. It can include your saved plugin data.", "backup_restore"]
];
function Tour() {
    const [page, change] = useState(0);
    const [title, body, panel] = steps[page];
    return <div style={{ display: "grid", gap: 12 }}>
        <h3>{page + 1} / {steps.length} · {title}</h3>
        <p>{body}</p>
        <Button variant="secondary" onClick={() => { closeModal(key); SettingsRouter.openUserSettings("vencord_" + panel + "_panel"); }}>Open page</Button>
        <Button variant="secondary" disabled={!page} onClick={() => change(page - 1)}>Back</Button>
        <Button onClick={() => page + 1 === steps.length ? closeModal(key) : change(page + 1)}>
            {page + 1 === steps.length ? "Finish" : "Next"}
        </Button>
    </div>;
}
function open() {
    openModal(props => <Modal {...props} title="HexCord tour"><Tour/></Modal>, { modalKey: key });
    settings.store.seen = true;
}
let timer: ReturnType<typeof setTimeout> | undefined;

export default definePlugin({
    name: "IllegalcordTutorial",
    description: "Take a guided HexCord tour on first enable. Reopen or reset the guide from the toolbox.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    toolboxActions: { "Open HexCord tour": open, "Show tour next startup"() { settings.store.seen = false; } },
    start() { if (!settings.store.seen) timer = setTimeout(() => { if (!settings.store.seen) open(); }, 1800); },
    stop() { clearTimeout(timer); closeModal(key); }
});
