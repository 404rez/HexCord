// HexCord adaptation of OpenCord · src/testcordplugins/ZIPplus/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { preview, type PreviewProps } from "../../prismdock/files11";
import { TextInput, useMemo, useState } from "@webpack/common";
export function directory(data: Uint8Array) {
    const v = new DataView(data.buffer, data.byteOffset, data.byteLength);
    const u16 = (offset: number) => v.getUint16(offset, true);
    const u32 = (offset: number) => v.getUint32(offset, true);
    let pos = data.length - 22;
    const end = Math.max(0, pos - 65535);
    while (pos >= end && (u32(pos) !== 0x06054b50 || pos + 22 + u16(pos + 20) !== data.length)) pos--;
    if (pos < end || u32(pos + 4) !== 0) throw Error("Unsupported archive");
    const count = u16(pos + 10);
    let p = u32(pos + 16);
    if (count > 4096 || p + u32(pos + 12) > pos) throw Error("Unsupported directory");
    const entries: { name: string; bytes: number; encrypted: boolean; }[] = [];
    const decoder = new TextDecoder();
    for (let i = 0; i < count; i++) {
        if (p + 46 > pos || u32(p) !== 0x02014b50) throw Error("Invalid directory");
        const len = u16(p + 28);
        const next = p + 46 + len + u16(p + 30) + u16(p + 32);
        if (next > pos || len > 1024) throw Error("Invalid entry");
        entries.push({ name: decoder.decode(data.subarray(p + 46, p + 46 + len)), bytes: u32(p + 24), encrypted: !!(u16(p + 8) & 1) });
        p = next;
    }
    return entries;
}
function View({ data }: PreviewProps) {
    const rows = useMemo(() => { try { return directory(data); } catch { return null; } }, [data]);
    const [query, change] = useState("");
    if (!rows) return <p>Invalid, split, ZIP64 or oversized directory.</p>;
    const matches = rows.filter(r => r.name.toLowerCase().includes(query.toLowerCase()));
    return <div style={{ overflow: "auto", maxHeight: 340 }}>
        <TextInput value={query} aria-label="Search archive paths" onChange={change}/>
        <p>{matches.length} matches · first 200 shown</p>
        {matches.slice(0, 200).map((r,i) => <p key={i}><bdi>{r.name}</bdi> · {r.bytes} bytes {r.encrypted && "· encrypted"}</p>)}
    </div>;
}

export default definePlugin({
    name: "Zip",
    description: "Search ZIP attachment directories and inspect entry sizes without extracting files.",
    authors: [{ name: "justjxke, SSnowly and benjii", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media", "Chat"],
    dependencies: ["MessageAccessoriesAPI"],
    ...preview("Browse ZIP", /\.zip$/i, 16384 * 1024, View)
});
