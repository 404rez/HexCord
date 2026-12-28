// HexCord adaptation of TestCord · src/testcordplugins/HtmlViewer/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { preview, type PreviewProps } from "../../prismdock/files11";
import { React, useMemo } from "@webpack/common";
const allowed = new Set("p b i strong em pre code blockquote ul li ol h1 h2 h3 h4 h5 h6 small sub sup br hr div span table tbody tr th td".split(" "));
function project(node: Node, depth: number, budget: { left: number; }): React.ReactNode {
    if (depth > 32 || --budget.left < 0) return null;
    if (node.nodeType === Node.TEXT_NODE) return node.textContent;
    const tag = node.nodeName.toLowerCase();
    if (["style","script","template","noscript","object","iframe","svg"].includes(tag)) return null;
    const props = { key: budget.left };
    if (tag === "br" || tag === "hr") return React.createElement(tag, props);
    const children = Array.from(node.childNodes).slice(0, Math.max(0, budget.left));
    return React.createElement(allowed.has(tag) ? tag : "div", props, children.map(child => project(child, depth + 1, budget)));
}
function View({ data }: PreviewProps) {
    const content = useMemo(() => {
        const template = document.createElement("template");
        template.innerHTML = new TextDecoder().decode(data);
        return project(template.content, 0, { left: 2500 });
    }, [data]);
    return <article style={{ overflow: "auto", maxHeight: 450, overflowWrap: "anywhere", padding: 12 }}>{content}</article>;
}

export default definePlugin({
    name: "HtmlViewer",
    description: "Read formatted HTML attachments without scripts, external resources or active links.",
    authors: [{ name: "modda", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media", "Chat"],
    dependencies: ["MessageAccessoriesAPI"],
    ...preview("Read HTML", /\.html?$/i, 512 * 1024, View)
});
