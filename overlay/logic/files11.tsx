// SPDX-License-Identifier: GPL-3.0-or-later
import { Button } from "@components/Button";
import type { MessageAttachment } from "@vencord/discord-types";
import { React, useEffect, useState } from "@webpack/common";
import type { ComponentType } from "react";

export function attachmentUrl(value: string) {
    try {
        const url = new URL(value);
        return (url.origin === "https://cdn.discordapp.com" || url.origin === "https://media.discordapp.net") &&
            !url.username && !url.password && /^\/(?:ephemeral-)?attachments\/\d+\/\d+\//.test(url.pathname);
    } catch { return false; }
}

export async function readAttachment(file: MessageAttachment, limit: number, signal: AbortSignal) {
    if (!attachmentUrl(file.url) || !Number.isSafeInteger(file.size) || file.size < 1 || file.size > limit)
        throw Error("Unsupported address or file size");
    const response = await fetch(file.url, { signal, redirect: "error", credentials: "omit", referrerPolicy: "no-referrer" });
    if (!response.ok || !response.body) throw Error("Attachment unavailable");
    const reader = response.body.getReader();
    const data = new Uint8Array(file.size);
    let offset = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) {
            if (offset !== file.size) throw Error("Incomplete attachment");
            return data;
        }
        if (value.length > file.size - offset) {
            await reader.cancel();
            throw Error("Unexpected attachment size");
        }
        data.set(value, offset);
        offset += value.length;
    }
}

export interface PreviewProps {
    data: Uint8Array<ArrayBuffer>;
    file: MessageAttachment;
}

export function preview(label: string, match: RegExp, limit: number, View: ComponentType<PreviewProps>) {
    const jobs = new Set<AbortController>();
    let active = false;
    const listeners = new Set<() => void>();
    function subscribe(listener: () => void) {
        listeners.add(listener);
        return () => { listeners.delete(listener); };
    }
    function setActive(value: boolean) {
        active = value;
        listeners.forEach(fn => fn());
    }
    function Accessory({ file }: { file: MessageAttachment; }) {
        return React.useSyncExternalStore(subscribe, () => active) ? <Preview file={file}/> : null;
    }
    function Preview({ file }: { file: MessageAttachment; }) {
        const [open, toggle] = useState(false);
        const [data, set] = useState<PreviewProps["data"]>();
        const [error, fail] = useState(false);
        useEffect(() => {
            if (!active || !open) return;
            const job = new AbortController();
            jobs.add(job);
            readAttachment(file, limit, job.signal).then(bytes => {
                if (!job.signal.aborted) set(bytes);
            }).catch(() => {
                if (!job.signal.aborted) fail(true);
            }).finally(() => jobs.delete(job));
            return () => { job.abort(); jobs.delete(job); };
        }, [open, file.url, file.size]);
        return <div style={{ marginBlock: 6 }}>
            <Button size="small" variant="secondary" onClick={() => { toggle(!open); set(undefined); fail(false); }}>
                {open ? "Close" : label} · {file.filename}
            </Button>
            {open && (error ? <p>Could not load this attachment.</p> : data ? <View data={data} file={file}/> : <p>Loading…</p>)}
        </div>;
    }
    return {
        renderMessageAccessory({ message }: { message?: { attachments?: MessageAttachment[]; }; }) {
            if (!active) return null;
            const files = message?.attachments?.filter(f => !f.spoiler && !f.filename.startsWith("SPOILER_") &&
                match.test(f.filename) && f.size > 0 && f.size <= limit && attachmentUrl(f.url));
            return files?.length ? <>{files.map(file => <Accessory key={file.id + file.url} file={file}/>)}</> : null;
        },
        start() { setActive(true); },
        stop() { setActive(false); jobs.forEach(job => job.abort()); jobs.clear(); }
    };
}

export function useBlob(data: PreviewProps["data"], type: string) {
    const [url, set] = useState("");
    useEffect(() => {
        const value = URL.createObjectURL(new Blob([data], { type }));
        set(value);
        return () => URL.revokeObjectURL(value);
    }, [data, type]);
    return url;
}
