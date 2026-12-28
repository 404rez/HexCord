// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Argon / SekaiStickers by MaiKokain and TheOriginalAyaka. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { Button } from "@components/Button";
import { saveFile } from "@utils/web";
import type { RenderModalProps } from "@vencord/discord-types";
import { closeModal, Menu, Modal, openModal, showToast, TextInput, useEffect, useRef, useState } from "@webpack/common";

const key = "hc-sticker-maker";
const settings = definePluginSettings({
    close: { type: OptionType.BOOLEAN, description: "Close after saving a PNG.", default: true },
    outline: { type: OptionType.BOOLEAN, description: "Draw a white outline around the caption.", default: true }
});

function Panel(props: RenderModalProps) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const [image, select] = useState<ImageBitmap>();
    const [text, edit] = useState("Hello!");
    const [values, change] = useState([48, -9, 50, 20]);
    const [color, tint] = useState("#444260");
    const version = useRef(0);
    useEffect(() => () => { version.current++; }, []);
    useEffect(() => () => image?.close(), [image]);
    useEffect(() => {
        const ctx = canvas.current?.getContext("2d");
        if (!ctx) return;
        ctx.clearRect(0, 0, 592, 512);
        if (image) {
            const scale = Math.min(592 / image.width, 512 / image.height);
            ctx.drawImage(image, (592 - image.width * scale) / 2, (512 - image.height * scale) / 2, image.width * scale, image.height * scale);
        }
        ctx.save();
        ctx.translate(values[2] * 5.92, values[3] * 5.12);
        ctx.rotate(values[1] * Math.PI / 180);
        ctx.font = "900 " + values[0] + "px sans-serif";
        ctx.lineJoin = "round";
        ctx.lineWidth = 9;
        ctx.strokeStyle = "#fff";
        ctx.fillStyle = color;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (settings.store.outline) ctx.strokeText(text, 0, 0, 560);
        ctx.fillText(text, 0, 0, 560);
        ctx.restore();
    }, [image, text, values, color]);
    async function load(file?: File) {
        const token = ++version.current;
        if (!file || file.size > 6000000 || !/^image\/(?:png|jpeg|webp)$/.test(file.type)) return showToast({ text: "Choose a PNG, JPEG or WebP under 6 MB." });
        try {
            const bitmap = await createImageBitmap(file);
            if (version.current !== token) bitmap.close();
            else select(bitmap);
        } catch { showToast({ text: "Could not read the artwork." }); }
    }
    return <Modal {...props} title="Sticker maker" size="sm">
        <input aria-label="Choose local artwork" type="file" accept="image/png,image/webp,image/jpeg" onChange={e => load(e.currentTarget.files?.[0])} />
        <canvas aria-label="Sticker preview" ref={canvas} width={592} height={512} style={{ width: "100%" }} />
        <TextInput value={text} onChange={edit} maxLength={70} aria-label="Caption" />
        <input type="color" aria-label="Text color" value={color} onChange={e => tint(e.currentTarget.value)} />
        {["Size", "Angle", "Horizontal", "Vertical"].map((label, index) =>
            <label key={index} style={{ color: "var(--text-normal)", display: "flex", justifyContent: "space-between" }}>
                {label} {values[index]}
                <input type="range" min={[18, -90, 0, 0][index]} max={[120, 90, 100, 100][index]} value={values[index]}
                    onChange={event => change(values.map((v, i) => index === i ? Number(event.currentTarget.value) : v))} />
            </label>)}
        <Button disabled={!image && !text.trim()} onClick={() => canvas.current?.toBlob(blob => {
            if (!blob) return showToast({ text: "PNG export failed." });
            saveFile(new File([blob], "sticker.png", { type: "image/png" }));
            if (settings.store.close) props.onClose();
        })}>Save PNG</Button>
    </Modal>;
}
function open() { openModal(props => <Panel {...props} />, { modalKey: key }); }

export default definePlugin({
    name: "SekaiStickers",
    description: "Design a transparent caption sticker from your own artwork with rotation, size, position and outline controls.",
    authors: [{ name: "MaiKokain and TheOriginalAyaka", id: 0n }],
    tags: ["Chat", "Media"],
    settings,
    toolboxActions: { "Create sticker": open },
    contextMenus: { "channel-attach"(children) { children.push(<Menu.MenuItem id="hc-sticker-maker" label="Create sticker" action={open} />); } },
    stop() { closeModal(key); }
});
