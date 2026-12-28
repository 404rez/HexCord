// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Equicord / Quoter by Samwich, thororen, neoarz and prism. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { closeModal, Menu, Modal, openModal, showToast } from "@webpack/common";

const settings = definePluginSettings({
    serif: { type: OptionType.BOOLEAN, description: "Set quoted text in a serif face.", default: true },
    watermark: { type: OptionType.STRING, description: "Optional footer, up to 32 characters.", default: "" },
    attribution: { type: OptionType.BOOLEAN, description: "Include the display name.", default: true }
});

const open = new Set<string>();

function quote(text: string, author: string) {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { serif, attribution, watermark } = settings.store;
    const font = serif ? "48px Georgia, serif" : "46px Arial, sans-serif";
    ctx.font = font;
    const lines: string[] = [];
    let line = "";
    for (const { segment } of new Intl.Segmenter(undefined, { granularity: "word" }).segment(text)) {
        if (line && ctx.measureText(line + segment).width > 1020) {
            lines.push(line.trimEnd());
            line = "";
        }
        if (segment.includes("\n")) {
            lines.push(line);
            line = "";
        } else line += segment;
        if (lines.length > 22) return;
    }
    if (line) lines.push(line);
    canvas.height = 310 + lines.length * 64;
    ctx.fillStyle = "#141517";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#eee9dc";
    ctx.font = "96px Georgia, serif";
    ctx.fillText("“", 84, 106);
    ctx.font = font;
    lines.forEach((value, i) => ctx.fillText(value, 90, 163 + 64 * i, 1020));
    ctx.fillStyle = "#b8bec7";
    ctx.font = "30px Arial, sans-serif";
    if (attribution) ctx.fillText("— " + author, 90, canvas.height - 98, 1020);
    ctx.font = "24px Arial, sans-serif";
    ctx.fillText([...watermark].slice(0, 32).join(""), 90, canvas.height - 48);
    return canvas.toDataURL("image/png");
}

export default definePlugin({
    name: "Quoter",
    description: "Preview and export a local PNG quote card from a message menu.",
    authors: [{ name: "Samwich, thororen, neoarz and prism", id: 0n }],
    tags: ["Chat", "Media"],
    settings,
    contextMenus: {
        message(children, { message }) {
            if (!message?.content?.trim()) return;
            children.push(<Menu.MenuItem id="hc-quote-card" label="Create quote image" action={() => {
                const png = quote(message.content.trim(), message.author.globalName || message.author.username);
                if (!png) return showToast({ text: "Cannot render this quote. Try a shorter message.", variant: "critical" });
                const key = openModal(props => (
                    <Modal {...props} title="Quote image" actions={[{
                        text: "Save PNG", variant: "primary", onClick() {
                            const a = document.createElement("a");
                            a.href = png;
                            a.download = "HexCord-quote.png";
                            a.click();
                            props.onClose();
                        }
                    }]}>
                        <img src={png} alt="Quote preview" style={{ maxWidth: "100%" }} />
                    </Modal>
                ), { onCloseCallback: () => { open.delete(key); } });
                open.add(key);
            }} />);
        }
    },
    stop() { open.forEach(key => closeModal(key)); open.clear(); }
});
