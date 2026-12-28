// HexCord adaptation of OpenCord · src/testcordplugins/pdf-viewer/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { preview, type PreviewProps, useBlob } from "../../prismdock/files11";
function View({ data, file }: PreviewProps) {
    const url = useBlob(data, "application/pdf");
    if (new TextDecoder().decode(data.slice(0, 5)) !== "%PDF-") return <p>Invalid PDF header.</p>;
    return url ? <object aria-label={file.filename} type="application/pdf" data={url} width="100%" height={500}>
        <p>PDF viewing is unavailable in this client.</p>
    </object> : null;
}

export default definePlugin({
    name: "PdfViewer",
    description: "Open PDF attachments up to 16 MiB inline with the built-in viewer where supported.",
    authors: [{ name: "vp9 and semon009", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media", "Chat"],
    dependencies: ["MessageAccessoriesAPI"],
    ...preview("Preview PDF", /\.pdf$/i, 16384 * 1024, View)
});
