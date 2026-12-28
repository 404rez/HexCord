// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Esharq / ScamLinkDetector by irritably. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { showToast, useEffect, useState } from "@webpack/common";

const settings = definePluginSettings({
    extra: { type: OptionType.STRING, description: "Additional blocked domains separated by commas.", default: "" }
});
let domains = new Set<string>();
let request: AbortController | undefined;
const callbacks = new Set<() => void>();

function Warning({ text }: { text: string; }) {
    const { extra } = settings.use(["extra"]);
    const [, redraw] = useState(0);
    useEffect(() => {
        const update = () => redraw(n => n + 1);
        callbacks.add(update);
        return () => { callbacks.delete(update); };
    }, []);
    const custom = new Set(extra.toLowerCase().split(",").map(s => s.trim()));
    for (const link of text.match(/https?:\/\/[^\s<>]+/gi) ?? []) {
        let host: string;
        try { host = new URL(link).hostname.toLowerCase().replace(/\.$/, ""); }
        catch { continue; }
        while (host.includes(".")) {
            if (domains.has(host) || custom.has(host))
                return <strong role="note" style={{ color: "var(--text-danger)" }}>Reported scam domain — {host}</strong>;
            host = host.slice(host.indexOf(".") + 1);
        }
    }
    return null;
}

export default definePlugin({
    name: "ScamLinkDetector",
    description: "Flag suspect links locally using the Discord AntiScam domain list downloaded on enable.",
    authors: [{ name: "irritably", id: 0n }],
    tags: ["Chat", "Privacy"],
    dependencies: ["MessageAccessoriesAPI"],
    settings,
    start() {
        const controller = request = new AbortController();
        fetch("https://raw.githubusercontent.com/Discord-AntiScam/scam-links/main/list.txt", {
            credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
            signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)])
        }).then(res => res.ok ? res.text() : Promise.reject()).then(text => {
            if (controller.signal.aborted) return;
            domains = new Set(text.toLowerCase().split(/\r?\n/).filter(line => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(line)));
            if (!domains.size) throw Error("Empty list");
            callbacks.forEach(fn => fn());
        }).catch(() => {
            if (!controller.signal.aborted) showToast({ text: "Scam list unavailable. Only custom domains will be checked.", variant: "critical" });
        });
    },
    stop() {
        request?.abort();
        domains.clear();
        callbacks.clear();
    },
    renderMessageAccessory({ message }) {
        return /https?:\/\//i.test(message?.content) ? <Warning text={message.content} /> : null;
    }
});
