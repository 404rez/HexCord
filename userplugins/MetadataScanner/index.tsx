// HexCord adaptation of OpenCord · src/testcordplugins/MetadataViewer/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { preview, type PreviewProps, useBlob } from "../../prismdock/files11";
import { saveFile } from "@utils/web";
import { showToast, useMemo, useRef } from "@webpack/common";
function imageMime(file: PreviewProps["file"]) {
    return /png$/i.test(file.filename) ? "image/png" : /webp$/i.test(file.filename) ? "image/webp" : "image/jpeg";
}
export function markers(data: Uint8Array) {
    const tags = ["Exif\x00\x00","eXIf","EXIF","XMP","xmpmeta","Photoshop","ICC_PROFILE","iCCP","tEXt","iTXt","zTXt","GPSLatitude","GPSLongitude"];
    const source = new TextDecoder("latin1").decode(data);
    return tags.filter(tag => source.includes(tag)).map(t => t.split("\x00")[0]);
}
function View({ data, file }: PreviewProps) {
    const url = useBlob(data, imageMime(file));
    const ref = useRef<HTMLImageElement>(null);
    const tags = useMemo(() => markers(data), [data]);
    function clean() {
        const img = ref.current;
        if (!img?.naturalWidth || img.naturalWidth * img.naturalHeight > 16000000)
            return showToast({ text: "Wait for a valid image under 16 megapixels." });
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        canvas.getContext("2d")!.drawImage(img, 0, 0);
        canvas.toBlob(b => {
            if (b) saveFile(new File([b], "flattened.png", { type: "image/png" }));
            else showToast({ text: "Could not render a copy." });
        });
    }
    return <div>
        {url && <img alt="" ref={ref} src={url} style={{ maxHeight: 140, maxWidth: "100%" }}/>}
        <p>Possible markers · {tags.join(", ") || "none detected"}. This scan cannot rule out location data.</p>
        <Button onClick={clean}>Save re-encoded PNG</Button>
    </div>;
}

export default definePlugin({
    name: "MetadataScanner",
    description: "Inspect JPEG, WebP and PNG metadata markers locally and export a flattened PNG copy.",
    authors: [{ name: "SirPhantom89", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media", "Chat"],
    dependencies: ["MessageAccessoriesAPI"],
    ...preview("Scan metadata", /\.(png|jpe?g|webp)$/i, 12288 * 1024, View)
});
