// SPDX-License-Identifier: GPL-3.0-or-later
// Based on nightcord / PreviewHTML by Nightcord. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { Button } from "@components/Button";
import { useMemo, useState } from "@webpack/common";
import { preview, type PreviewProps } from "../../prismdock/files11";

const settings = definePluginSettings({
    height: { type: OptionType.NUMBER, description: "Preview height in pixels (180–640).", default: 360 },
    zoom: { type: OptionType.NUMBER, description: "Initial zoom in percent (50–100).", default: 100 }
});
const allowed = new Set("style p em strong b i code pre blockquote h1 h2 h3 h4 h5 h6 br div span main aside header footer small ul ol li nav article section a table tbody tr th td hr details summary figure figcaption".split(" "));
const attrs = new Set(["id", "class", "style", "dir", "lang", "colspan", "rowspan"]);
export function layout(source: string) {
    const template = document.createElement("template");
    template.innerHTML = source;
    const elements = template.content.querySelectorAll("*");
    if (elements.length > 2000) return "<p>Document too complex for layout preview.</p>";
    for (const element of elements) {
        if (element.namespaceURI !== "http://www.w3.org/1999/xhtml" || !allowed.has(element.localName)) {
            element.remove();
            continue;
        }
        for (const attr of Array.from(element.attributes))
            if (!attrs.has(attr.name)) element.removeAttribute(attr.name);
    }
    return '<!DOCTYPE html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">' +
        "<style>body{background:white;color:black;overflow-wrap:anywhere}*{animation:none!important;transition:none!important}</style>" + template.innerHTML;
}
function View({ data }: PreviewProps) {
    const [zoom, change] = useState(Math.min(100, Math.max(50, settings.store.zoom)));
    const [width, resize] = useState(390);
    const [tall, expand] = useState(false);
    const height = Math.min(640, Math.max(180, settings.store.height)) + (tall ? 160 : 0);
    const source = useMemo(() => layout(new TextDecoder().decode(data)), [data]);
    return <div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBlock: 6 }}>
            <Button onClick={() => change(zoom === 100 ? 75 : zoom === 75 ? 50 : 100)}>Zoom {zoom}%</Button>
            <Button onClick={() => resize(width === 390 ? 768 : width === 768 ? 1280 : 390)}>Width {width}px</Button>
            <Button onClick={() => expand(!tall)}>{tall ? "Shrink" : "Expand"}</Button>
        </div>
        <div style={{ overflow: "auto", height }}>
            <iframe title="Local attachment layout" sandbox="" referrerPolicy="no-referrer" srcDoc={source}
                style={{ width, height: height * 100 / zoom, border: 0, transformOrigin: "top left", transform: "scale(" + zoom / 100 + ")" }} />
        </div>
    </div>;
}

export default definePlugin({
    name: "PreviewHTML",
    description: "Inspect HTML attachment layouts with CSS, zoom and viewport controls in a script-free sandbox.",
    authors: [{ name: "Nightcord", id: 0n }],
    tags: ["Media", "Chat"],
    settings,
    dependencies: ["MessageAccessoriesAPI"],
    ...preview("Inspect layout", /\.html?$/i, 256 * 1024, View)
});
