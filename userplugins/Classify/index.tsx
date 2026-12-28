/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord Classify by Kyuuhachi.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    prefix: { type: OptionType.STRING, default: "", description: "Only include names starting with this prefix", onChange: rebuild },
});

let observer: MutationObserver | undefined;

function annotate(element: Element) {
    const names = Array.from(element.classList, token => /^([\w-]+)_[a-z\d]{6}$/i.exec(token)?.[1])
        .filter(name => name?.startsWith(settings.store.prefix));
    if (names.length) element.setAttribute("data-hc-class", names.join(" "));
    else element.removeAttribute("data-hc-class");
}

function visit(root: Element) {
    annotate(root);
    root.querySelectorAll("[class]").forEach(annotate);
}

function rebuild() {
    if (observer) visit(document.body);
}

export default definePlugin({
    name: "Classify",
    description: "Expose stable CSS module names through data-hc-class for themes, e.g. [data-hc-class~=messageContent].",
    authors: [{ name: "Kyuuhachi", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Developers","Customisation"],
    settings,
    start() {
        if (observer) return;
        observer = new MutationObserver(records => {
            for (const record of records) {
                if (record.type === "attributes" && record.target instanceof Element) annotate(record.target);
                else for (const node of record.addedNodes) if (node instanceof Element) visit(node);
            }
        });
        observer.observe(document.body, { childList: true, subtree: true, attributeFilter: ["class"] });
        rebuild();
    },
    stop() {
        observer?.disconnect();
        observer = undefined;
        document.querySelectorAll("[data-hc-class]").forEach(el => el.removeAttribute("data-hc-class"));
    }
});
