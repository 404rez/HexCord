/*
 * Vencord, a Discord client mod
 * Copyright (c) 2023 Vendicated, camila314, and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord · src/equicordplugins/keywordNotify/index.tsx
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { closeModal, Modal, NavigationRouter, openModal, UserStore, useState } from "@webpack/common";
import { inspect, notify, resetAlerts } from "../../prismdock/alerts09";

const settings = definePluginSettings({
    terms: { type: OptionType.STRING, default: "", description: "Words or phrases separated by | (up to 50)" },
    bots: { type: OptionType.BOOLEAN, default: false, description: "Include bot messages" },
    exact: { type: OptionType.BOOLEAN, default: false, description: "Require matching capitalization" },
    active: { type: OptionType.BOOLEAN, default: false, description: "Include the current channel" },
    limit: { type: OptionType.NUMBER, default: 30, min: 1, max: 100, description: "Maximum session history size" }
});
const modalKey = "hc-keyword-hits";
const hits: { path: string; location: string; term: string; me: string; }[] = [];
function clear() { hits.length = 0; closeModal(modalKey); }
function History({ close }: { close: () => void; }) {
    const [rows, setRows] = useState(() => hits.filter(row => row.me === UserStore.getCurrentUser()?.id));
    return <div style={{ display: "grid", gap: 8, color: "var(--text-default)" }}>
        {rows.length ? rows.map(row => <Button key={row.path} onClick={() => {
            if (row.me === UserStore.getCurrentUser()?.id) NavigationRouter.transitionTo(row.path);
            close();
        }}>{row.term} · {row.location}</Button>) : "No matches this session"}
        <Button onClick={() => { hits.length = 0; setRows([]); }}>Clear history</Button>
    </div>;
}
function open() {
    openModal(props => <Modal {...props} title="Recent keyword matches" size="md"><History close={props.onClose}/></Modal>, { modalKey });
}

export default definePlugin({
    name: "KeywordNotify",
    description: "Receive alerts for matching words or phrases and revisit recent hits from the toolbox.",
    authors: [{ name: "camila314, x3rt and benjas333", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Notifications"],
    settings,
    settingsAboutComponent: () => <Button onClick={open}>Recent matches</Button>,
    toolboxActions: { "Recent keyword matches": open },
    flux: {
        MESSAGE_CREATE({ message }) {
            const s = settings.store;
            if (!s.terms || !message?.content || (!s.bots && message.author?.bot)) return;
            const normalize = (text: string) => s.exact ? text : text.toLowerCase();
            const content = normalize(message.content);
            const term = s.terms.split("|", 50).map(t => t.trim()).find(t => t && content.includes(normalize(t)));
            if (!term) return;
            const hit = inspect(message, s.active);
            if (!hit || hits.some(row => row.path === hit.path)) return;
            hits.unshift({ path: hit.path, location: hit.location, term, me: hit.me });
            hits.splice(Math.max(1, Math.min(100, s.limit)));
            notify(hit, "Keyword matched");
        },
        LOGOUT() { clear(); resetAlerts(); }
    },
    stop: clear
});
