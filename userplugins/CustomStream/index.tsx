/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of nightcord CustomStream.
import definePlugin, { OptionType } from "@utils/types";
import { showToast, useState } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
let index = 0, generation = 0;
const settings = definePluginSettings({
    enabledForPreview: { type: OptionType.BOOLEAN, default: false, description: "Publish selected images to Discord when it requests a stream preview" },
    mode: { type: OptionType.SELECT, description: "Preview selection", options: [
        { label: "Selected slide", value: "still", default: true }, { label: "Rotate", value: "cycle" }, { label: "Shuffle", value: "random" }
    ] },
    profile: { type: OptionType.SELECT, description: "Collection", options: [
        { label: "Work", value: "work", default: true }, { label: "Games", value: "games" }, { label: "Other", value: "other" }
    ], onChange() { index = 0; } },
    crop: { type: OptionType.BOOLEAN, default: false, description: "Fill the preview by cropping new images from the center" },
    slides: { type: OptionType.CUSTOM, default: {} as Record<string, string[]> },
    gallery: { type: OptionType.COMPONENT, component: Gallery }
});
async function add(file: File) {
    const { profile } = settings.store;
    const token = generation;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 4194304) return showToast({ text: "Select a PNG, JPEG or WebP under 4 MB" });
    try {
        const image = await createImageBitmap(file, { resizeWidth: 640 });
        if (token !== generation) { image.close(); return; }
        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = 360;
        const ctx = canvas.getContext("2d")!;
        const factor = (settings.store.crop ? Math.max : Math.min)(640 / image.width, 360 / image.height);
        const w = image.width * factor, h = image.height * factor;
        ctx.drawImage(image, (640 - w) / 2, (360 - h) / 2, w, h);
        image.close();
        const value = canvas.toDataURL("image/jpeg", 0.7);
        const { slides } = settings.store;
        const rows = slides[profile] ?? [];
        if (rows.length >= 4 || value.length > 180000) return showToast({ text: "Collection full or image too complex" });
        settings.store.slides = { ...slides, [profile]: [...rows, value] };
    } catch { showToast({ text: "Could not decode image" }); }
}
export function moveSlide(profile: string, from: number, to: number) {
    const { slides } = settings.store;
    const rows = [...slides[profile] ?? []];
    if (from < 0 || from >= rows.length || to < 0 || to >= rows.length) return index;
    [rows[from], rows[to]] = [rows[to], rows[from]];
    settings.store.slides = { ...slides, [profile]: rows };
    if (index === from) index = to;
    else if (index === to) index = from;
    return index;
}
function Gallery() {
    const { slides, profile } = settings.use(["slides", "profile"]);
    const rows = slides[profile] ?? [];
    const [selected, select] = useState(index);
    return <div style={{ color: "var(--text-normal)", display: "grid", gap: 8 }}>
        <label>Public preview images (four per collection)
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => {
                const f = e.currentTarget.files?.[0];
                if (f) add(f);
                e.currentTarget.value = "";
            }}/>
        </label>
        {rows.map((src, i) => <div key={i} style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <img src={src} width={110} alt={"Slide " + (i + 1)}/>
            <Button onClick={() => select(index = i)}>{i === selected ? "Selected" : "Choose"}</Button>
            <Button variant="secondary" disabled={!i} onClick={() => select(moveSlide(profile, i, i - 1))}>Earlier</Button>
            <Button variant="secondary" onClick={() => {
                select(index = 0);
                settings.store.slides = { ...slides, [profile]: rows.filter((_, n) => n !== i) };
            }}>Remove</Button>
        </div>)}
    </div>;
}

export default definePlugin({
    name: "CustomStream",
    description: "Use local image slides as public stream previews. Pick a collection and choose a single image, rotation or shuffle.",
    authors: [{ name: "Nightcord and TopQ", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    patches: [{
        find: "\"ApplicationStreamPreviewUploadManager\"",
        replacement: {
            match: /\{thumbnail:(\i)\}/,
            replace: "{thumbnail:$self.getCustomThumbnail($1)}"
        }
    }],
    getCustomThumbnail(original: string) {
        const { slides, profile, enabledForPreview, mode } = settings.store;
        const rows = slides[profile];
        if (!enabledForPreview || !rows?.length) return original;
        const value = rows[index % rows.length];
        if (mode === "cycle") index = (index + 1) % rows.length;
        if (mode === "random" && rows.length > 1) index = (index + 1 + Math.floor(Math.random() * (rows.length - 1))) % rows.length;
        return value.startsWith("data:image/jpeg;base64,") ? value : original;
    },
    stop() { generation++; index = 0; }
});
