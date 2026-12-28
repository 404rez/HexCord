/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Adapted from LOSTSTR's OpenCord src/esharqplugins/esharqDiagnostics.
 */
import { isPluginEnabled, plugins } from "@api/PluginManager";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import ErrorBoundary from "@components/ErrorBoundary";
import definePlugin, { OptionType, type Plugin } from "@utils/types";
import type { RenderModalProps } from "@vencord/discord-types";
import { closeModal, Modal, openModal, TextInput, useEffect, useState } from "@webpack/common";

const modalKey = "hc-plugin-diagnostics";
const settings = definePluginSettings({
    interval: {
        type: OptionType.NUMBER,
        description: "Seconds between scans while open (minimum 2). Set to 0 for manual scans.",
        default: 0, min: 0, max: 60
    }
});

export function snapshot() {
    const rows = (Object.values(plugins) as Plugin[]).filter(p => isPluginEnabled(p.name)).map(p => {
        const events = Object.keys(p.flux ?? {});
        const menus = Object.keys(p.contextMenus ?? {});
        const commands = p.commands?.map(c => "/" + c.name) ?? [];
        const ui = [
            p.chatBarButton && "Chat button", p.messagePopoverButton && "Message button",
            p.renderMessageAccessory && "Accessory", p.renderMessageDecoration && "Decoration",
            p.managedStyle && "Managed style", p.userProfileBadge && "Profile badge"
        ].filter(Boolean);
        const patches = p.patches?.length ?? 0;
        const details = [...events, ...menus, ...commands, ...ui];
        return { name: p.name, started: !!p.started, patches, events: events.length, menus: menus.length,
            commands: commands.length, ui: ui.length, details, total: patches + details.length };
    });
    const heap = (performance as Performance & { memory?: { usedJSHeapSize: number; }; }).memory?.usedJSHeapSize;
    return { rows, heap: heap ? Math.round(heap / 1048576) : null, time: new Date().toLocaleTimeString() };
}

function Report(props: RenderModalProps) {
    const [report, setReport] = useState(snapshot);
    const [query, setQuery] = useState("");
    const [byName, setByName] = useState(false);
    const seconds = settings.store.interval;
    useEffect(() => {
        if (!seconds) return;
        const timer = setInterval(() => setReport(snapshot()), Math.max(2, seconds) * 1000);
        return () => clearInterval(timer);
    }, [seconds]);
    const rows = report.rows.filter(r => [r.name, ...r.details].join(" ").toLowerCase().includes(query.trim().toLowerCase()))
        .sort((a,b) => (!byName && b.total - a.total) || a.name.localeCompare(b.name));
    return <Modal {...props} title="Plugin diagnostics" size="lg" actions={[
        { text: "Refresh", variant: "primary", onClick: () => setReport(snapshot()) },
        { text: "Close", variant: "secondary", onClick: props.onClose }
    ]}>
        <div style={{ color: "var(--text-default)", display: "grid", gap: 12, padding: 12 }}>
            <p>{report.rows.length} enabled · {report.time}{report.heap !== null && " · Renderer heap " + report.heap + " MiB"}</p>
            <p>Counts cover declared integrations. Expand a row for details. Runtime registrations and per-plugin CPU usage are unavailable.</p>
            <TextInput autoFocus aria-label="Filter integrations" placeholder="Plugin, event, menu or command" value={query} onChange={setQuery}/>
            <Button onClick={() => setByName(!byName)}>{byName ? "Sort by count" : "Sort by name"}</Button>
            {!rows.length && <span role="status">No matching integrations</span>}
            {rows.map(r => <details key={r.name}>
                <summary style={{ cursor: "pointer" }}>{r.name} · {r.total} declared · {r.started ? "started" : "not started"}</summary>
                <p>{r.patches} patches · {r.events} events · {r.menus} menus · {r.commands} commands · {r.ui} UI elements</p>
                <p style={{ overflowWrap: "anywhere" }}>{r.details.join(", ")}</p>
            </details>)}
        </div>
    </Modal>;
}

function inspect() {
    openModal(props => <ErrorBoundary><Report {...props}/></ErrorBoundary>, { modalKey });
}

export default definePlugin({
    name: "EsharqDiagnostics",
    description: "Inspect enabled plugins, their declared integrations and renderer heap from plugin settings or the toolbox.",
    tags: ["Developers", "Utility"],
    authors: [{ name: "LOSTSTR", id: 0n }, { name: "HexCord", id: 0n }],
    settings,
    toolboxActions: { "Plugin diagnostics": inspect },
    settingsAboutComponent: () => <Button onClick={inspect}>Inspect enabled plugins</Button>,
    stop() { closeModal(modalKey); }
});
