// SPDX-License-Identifier: GPL-3.0-or-later
// Based on evencord / QuoterEnhanced by Samwich, thororen, neoarz and prism. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { Button } from "@components/Button";
import { saveFile } from "@utils/web";
import { closeModal, Menu, Modal, openModal, showToast } from "@webpack/common";

const settings = definePluginSettings({
    gray: { type: OptionType.BOOLEAN, description: "Use a grayscale avatar.", default: true },
    marks: { type: OptionType.BOOLEAN, description: "Wrap the quote in quotation marks.", default: true },
    watermark: { type: OptionType.STRING, description: "Optional footer up to 32 characters.", default: "" },
    rtl: { type: OptionType.BOOLEAN, description: "Force right-to-left layout. Arabic and Hebrew are detected automatically.", default: false }
});
const key = "hc-quote-portrait";
let loading: HTMLImageElement | undefined;
function close() {
    if (loading) loading.onload = loading.onerror = null;
    loading = undefined;
    closeModal(key);
}
function portrait(text: string, author: string, avatar: string) {
    close();
    if (!/^https:\/\/(?:cdn\.discordapp\.com|media\.discordapp\.net)\//.test(avatar)) return showToast({ text: "Avatar unavailable." });
    const image = loading = new Image();
    image.crossOrigin = "anonymous";
    image.referrerPolicy = "no-referrer";
    image.onerror = () => showToast({ text: "Could not load the Discord avatar." });
    image.onload = () => {
        if (image !== loading) return;
        const canvas = document.createElement("canvas");
        canvas.width = 1080; canvas.height = 1350;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const { gray, marks, watermark, rtl } = settings.store;
        const right = rtl || /[\u0590-\u08ff]/.test(text);
        ctx.fillStyle = "#191a20"; ctx.fillRect(0, 0, 1080, 1350);
        ctx.save();
        ctx.beginPath(); ctx.arc(540, 248, 160, 0, Math.PI * 2); ctx.clip();
        if (gray) ctx.filter = "grayscale(1)";
        ctx.drawImage(image, 380, 88, 320, 320); ctx.restore();
        ctx.direction = right ? "rtl" : "ltr";
        ctx.textAlign = right ? "right" : "left";
        const x = right ? 980 : 100;
        ctx.font = '54px "Segoe UI", sans-serif';
        ctx.fillStyle = "#f3eee5";
        const lines: string[] = [];
        const quote = marks ? "“" + text + "”" : text;
        for (const paragraph of quote.split("\n")) {
            let line = "";
            for (const word of paragraph.split(/\s+/)) {
                if (line && ctx.measureText(line + " " + word).width > 880) { lines.push(line); line = ""; }
                line = line ? line + " " + word : word;
            }
            lines.push(line);
        }
        if (lines.length > 8) return showToast({ text: "Choose a shorter message for portrait layout." });
        lines.forEach((value, i) => ctx.fillText(value, x, 540 + i * 78, 880));
        ctx.font = '38px "Segoe UI", sans-serif'; ctx.fillStyle = "#bdbfc7";
        ctx.fillText(author, x, 1210, 880);
        ctx.font = "26px sans-serif"; ctx.fillText(watermark.slice(0, 32), x, 1270, 880);
        openModal(props => <Modal {...props} title="Portrait quote" size="sm">
            <img src={canvas.toDataURL()} alt={text} style={{ width: "100%" }} />
            <Button onClick={() => canvas.toBlob(blob => {
                if (blob) saveFile(new File([blob], "portrait.png", { type: "image/png" }));
            })}>Save PNG</Button>
        </Modal>, { modalKey: key });
    };
    image.src = avatar;
}

export default definePlugin({
    name: "QuoterEnhanced",
    description: "Make a portrait quote with the author’s avatar, right-to-left layout and optional grayscale.",
    authors: [{ name: "Samwich, thororen, neoarz and prism", id: 0n }],
    tags: ["Chat", "Media"],
    settings,
    stop: close,
    flux: { LOGOUT: close },
    contextMenus: {
        message(children, { message }) {
            if (!message?.content?.trim() || message.blocked || message.content.includes("||") || !message.author?.getAvatarURL) return;
            children.push(<Menu.MenuItem id="hc-portrait" label="Make portrait quote"
                action={() => portrait(message.content, message.author.globalName || message.author.username, message.author.getAvatarURL(undefined, 512))} />);
        }
    }
});
