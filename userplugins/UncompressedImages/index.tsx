// HexCord adaptation of nightcord · src/nightcordplugins/uncompressedImages/index.ts
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { preview, type PreviewProps, useBlob } from "../../prismdock/files11";
import { useState } from "@webpack/common";
import { saveFile } from "@utils/web";
function View({ file, data }: PreviewProps) {
    const [zoom, toggle] = useState(false);
    const ext = file.filename.split(".").pop()!.toLowerCase();
    const mime = "image/" + (ext === "jpg" ? "jpeg" : ext);
    const url = useBlob(data, mime);
    return <div>
        <Button onClick={() => toggle(!zoom)}>{zoom ? "Fit" : "Actual size"}</Button>
        <Button onClick={() => saveFile(new File([data], "original." + ext, { type: mime }))}>Save original</Button>
        <div style={{ maxHeight: 540, overflow: "auto" }}>
            {url && <img alt={file.filename} style={{ maxWidth: zoom ? "none" : "100%" }} src={url}/>}
        </div>
    </div>;
}

export default definePlugin({
    name: "UncompressedImages",
    description: "Inspect the original Discord image at full resolution without proxy resizing or re-encoding.",
    authors: [{ name: "Knew", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media", "Chat"],
    dependencies: ["MessageAccessoriesAPI"],
    ...preview("View original", /\.(png|jpe?g|webp|gif|avif)$/i, 24576 * 1024, View)
});
