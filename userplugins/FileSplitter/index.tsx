/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Endcord FileSplitter by rootpoi and kraethis.
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import definePlugin, { OptionType } from "@utils/types";
import { saveFile } from "@utils/web";
import { closeModal, Modal, openModal, useState } from "@webpack/common";

const settings = definePluginSettings({
    chunkSize: { type: OptionType.NUMBER, description: "Part size in MiB (1–100)", default: 10, min: 1, max: 100 },
    showProgress: { type: OptionType.BOOLEAN, description: "Track which parts you have requested to save", default: true }
});
const MIB = 1024 * 1024;
const LIMIT = 512 * MIB;
const modal = "hc-file-splitter";
let enabled = false;

// The transfer ID groups parts. It isn't a content checksum.
export function split(file: File, mb: number): File[] {
    if (!Number.isInteger(mb) || mb < 1 || mb > 100) throw Error("Choose a whole number from 1 to 100 MiB.");
    if (!file.size || file.size > LIMIT) throw Error("Select a nonempty file up to 512 MiB.");
    const bytes = mb * MIB;
    const count = Math.ceil(file.size / bytes);
    if (count < 2) throw Error("Choose a part size smaller than this file.");
    const id = crypto.randomUUID().slice(0, 12).replace("-", "");
    const name = file.name.replace(/[^\w .-]/g, "_").slice(0, 96);
    return Array.from({ length: count }, (_, i) => new File(
        [file.slice(i * bytes, (i + 1) * bytes)],
        name + "." + id + "." + file.size + "." + (i + 1) + "-of-" + count + ".hcpart",
        { type: "application/octet-stream" }
    ));
}

export function joinParts(parts: File[]): File {
    if (parts.length < 2 || parts.length > 512) throw Error("Choose all the parts from one split.");
    const ordered = new Map<number, File>();
    let group = "", name = "", size = 0;
    for (const part of parts) {
        const m = /^([\w .-]{1,96})\.([0-9a-f]{11})\.(\d{1,9})\.(\d{1,3})-of-(\d{1,3})\.hcpart$/.exec(part.name);
        if (!m || Number(m[5]) !== parts.length || Number(m[3]) > LIMIT ||
            (group && (group !== m[2] || name !== m[1] || size !== Number(m[3]))))
            throw Error("Missing or mixed parts. Keep the original part names.");
        const index = Number(m[4]);
        if (!index || index > parts.length || ordered.has(index)) throw Error("Duplicate or invalid part number.");
        ordered.set(index, part);
        [, name, group] = m;
        size = Number(m[3]);
    }
    const stride = ordered.get(1)!.size;
    const tail = size - stride * (parts.length - 1);
    if (!stride || stride % MIB || stride > 100 * MIB || tail < 1 || tail > stride)
        throw Error("Incorrect part sizes.");
    const files = Array.from({ length: parts.length }, (_, i) => ordered.get(i + 1)!);
    if (files.some((file, i) => file.size !== (i + 1 === parts.length ? tail : stride)))
        throw Error("A part is truncated or too large.");
    // Do not infer an executable file association from another person's part names.
    return new File(files, name + ".restored.bin", { type: "application/octet-stream" });
}

function Panel() {
    const { chunkSize, showProgress } = settings.use(["chunkSize", "showProgress"]);
    const [output, set] = useState<File[]>([]);
    const [saved, mark] = useState<number[]>([]);
    const [message, report] = useState("");
    function process(input: HTMLInputElement, merge: boolean) {
        const files = Array.from(input.files ?? []);
        input.value = "";
        if (!enabled || !files.length) return;
        set([]); mark([]);
        try {
            const result = merge ? [joinParts(files)] : split(files[0], chunkSize);
            set(result);
            report(merge ? "Ready. Verify the contents before restoring the original extension." : result.length + " parts ready.");
        } catch (e) { report(e instanceof Error ? e.message : "Cannot process these files."); }
    }
    return <>
        <p>Local files only, up to 512 MiB. Save parts individually and keep their names intact. Rejoining checks sizes and numbering, not file contents.</p>
        <label>Split into {chunkSize} MiB parts <input type="file" onChange={e => process(e.currentTarget, false)}/></label>
        <p><label>Rejoin parts <input type="file" multiple accept=".hcpart" onChange={e => process(e.currentTarget, true)}/></label></p>
        <p role="status">{message} {showProgress && output.length > 0 && saved.length + " of " + output.length + " saves requested."}</p>
        {output.length > 0 && <Button onClick={() => { set([]); report(""); mark([]); }}>Clear files</Button>}
        <div style={{ maxHeight: 260, overflow: "auto", overflowWrap: "anywhere" }}>
            {output.map((file, i) => <div key={file.name}>
                <span>{file.name} · {file.size.toLocaleString()} bytes</span>
                <Button onClick={() => {
                    if (!enabled) return;
                    saveFile(file);
                    mark(items => items.includes(i) ? items : [...items, i]);
                }}>{saved.includes(i) && showProgress ? "Save again" : "Save"}</Button>
            </div>)}
        </div>
    </>;
}

export default definePlugin({
    name: "FileSplitter",
    description: "Split a local file into numbered parts and rejoin a complete set without uploading or running scripts.",
    authors: [{ name: "rootpoi and kraethis", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    start() { enabled = true; },
    stop() { enabled = false; closeModal(modal); },
    settingsAboutComponent: () => enabled ? <Panel/> : <p>Enable FileSplitter to work with local files.</p>,
    toolboxActions: {
        "Split or rejoin a local file": () => {
            if (enabled) openModal(props => <Modal {...props} title="File splitter"><Panel/></Modal>, { modalKey: modal });
        }
    }
});
