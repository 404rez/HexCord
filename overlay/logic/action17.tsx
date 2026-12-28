// SPDX-License-Identifier: GPL-3.0-or-later
// Source revisions, copyright notices and licenses are recorded in action17.md.
// The host verifies the exact source bytes first. No downloaded JavaScript is run.
import { addContextMenuPatch, removeContextMenuPatch, type NavContextMenuPatchCallback } from "@api/ContextMenu";
import { copyWithToast } from "@utils/discord";
import { GuildRoleStore, Menu, React, SelectedGuildStore, showToast } from "@webpack/common";

function menu(nav: string | string[], patch: NavContextMenuPatchCallback) {
    let active = true;
    const guarded: NavContextMenuPatchCallback = (children, props) => {
        if (active) patch(children, props ?? {});
    };
    addContextMenuPatch(nav, guarded);
    return () => {
        active = false;
        removeContextMenuPatch(nav, guarded);
    };
}

function required(value?: string) {
    if (!value) throw Error("Unsupported action source");
    return value;
}

function textAction(nav: string | string[], id: string, get: (props: any) => [string, () => void] | undefined) {
    let active = true;
    const remove = menu(nav, (children, props) => {
        const row = get(props);
        if (row) children.push(<Menu.MenuItem id={"hc-" + id} label={row[0]} action={() => { if (active) row[1](); }} />);
    });
    return () => { active = false; remove(); };
}

function copied(label: string, text: string): [string, () => void] {
    return [label, () => void copyWithToast(text).catch(() => showToast({ text: "Clipboard write failed." }))];
}

// Adapted from Mooshieblob1/copy-webp. Only read Discord-hosted attachment images.
function checkPixels(width: number, height: number) {
    if (!width || !height || width > 8192 || height > 8192 || width * height > 16000000)
        throw Error("Image too large");
}

function checkHeader(data: Uint8Array) {
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    const signature = view.getUint32(0);
    if (signature === 0x89504e47) return checkPixels(view.getUint32(16), view.getUint32(20));
    if (signature === 0x47494638) return checkPixels(view.getUint16(6, true), view.getUint16(8, true));
    if (signature === 0x52494646 && view.getUint32(8) === 0x57454250) {
        switch (view.getUint32(12)) {
            case 0x56503858:
                return checkPixels(1+(view.getUint32(24,true)&0xffffff),1+(view.getUint32(26,true)>>>8));
            case 0x5650384c:
                return checkPixels(1+(view.getUint32(21,true)&16383),1+((view.getUint32(21,true)>>>14)&16383));
            case 0x56503820:
                return checkPixels(view.getUint16(26,true)&16383,view.getUint16(28,true)&16383);
        }
    }
    if (view.getUint16(0) === 0xffd8) {
        for (let pos=2;pos+9<data.length && data[pos]===255;) {
            const marker=data[pos+1];
            if (marker===255) { pos++; continue; }
            if (marker>=192 && marker<=207 && ![196,200,204].includes(marker))
                return checkPixels(view.getUint16(pos+7),view.getUint16(pos+5));
            const size=view.getUint16(pos+2);
            if (size<2 || marker===218) break;
            pos+=size+2;
        }
    }
    throw Error("Unknown image layout");
}

function imageCopy(source: string) {
    const label = required(source.match(/label="([^"]+)"/)?.[1]);
    const host = required(source.match(/const CDN_URL = "([^"]+)"/)?.[1]);
    const controller = new AbortController();
    const { signal } = controller;
    let busy = false;
    async function copy(url: URL) {
        if (busy || signal.aborted) return;
        busy = true;
        try {
            const limit = 8 * 1024 * 1024;
            const response = await fetch(url, {
                credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
                signal: AbortSignal.any([signal, AbortSignal.timeout(15000)])
            });
            const length = Number(response.headers.get("content-length"));
            if (!response.ok || !response.body || length > limit ||
                !/^image\/(webp|png|gif|jpeg)(;|$)/i.test(response.headers.get("content-type") ?? "")) {
                await response.body?.cancel();
                throw Error("Unsupported attachment");
            }
            const stream=response.body.getReader();
            const chunks:Uint8Array<ArrayBuffer>[]=[];
            let total=0;
            try {
                while(true){
                    const part=await stream.read();
                    if(part.done)break;
                    total+=part.value.byteLength;
                    if(signal.aborted || total>limit)throw Error("Attachment too large");
                    chunks.push(part.value.slice());
                }
            } finally { await stream.cancel().catch(()=>{}); }
            const blob=new Blob(chunks);
            checkHeader(new Uint8Array(await blob.arrayBuffer()));
            if (signal.aborted) return;
            const bitmap = await createImageBitmap(blob);
            try {
                if (signal.aborted) return;
                checkPixels(bitmap.width, bitmap.height);
                const canvas = document.createElement("canvas");
                canvas.width = bitmap.width;
                canvas.height = bitmap.height;
                canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
                const png = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
                if (signal.aborted || !png) return;
                await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
                if (!signal.aborted) showToast({ text: "Copied PNG to clipboard." });
            } finally { bitmap.close(); }
        } catch {
            if (!signal.aborted) showToast({ text: "Could not copy image. Check the attachment, size and clipboard access." });
        } finally { busy = false; }
    }
    const remove = textAction(["message", "image-context"], "copy-png", props => {
        const raw = props.itemSrc ?? props.src ?? props.mediaItem?.url ?? props.itemHref;
        if (typeof raw !== "string" || !URL.canParse(raw)) return;
        const url = new URL(raw);
        if (url.username || url.password || !["https://" + host, "https://media.discordapp.net"].includes(url.origin) ||
            !/^\/(?:ephemeral-)?attachments\/\d+\/\d+\/[^/]+\.(?:webp|png|jpe?g|gif)$/i.test(url.pathname)) return;
        url.host = host;
        for (const key of ["width", "height", "format", "quality", "size"]) url.searchParams.delete(key);
        return [label, () => void copy(url)];
    });
    return () => { controller.abort(); remove(); };
}

function roleBadges(source: string) {
    const label = required(source.match(/label="([^"]+)"/)?.[1]);
    const hidden = new Set<string>();
    const style = document.createElement("style");
    const refresh = () => {
        const guild = SelectedGuildStore.getGuildId();
        style.textContent = guild && hidden.has(guild) ?
            ':is([id^="chat-messages-"],[class*="member_"]) :is([class*="roleIcon_"],img[src*="/role-icons/"]){display:none!important}' : "";
    };
    let active = true;
    const remove = menu("guild-context", (children, { guild }) => {
        if (!guild?.id) return;
        children.push(<Menu.MenuCheckboxItem id="hc-role-icons" checked={hidden.has(guild.id)} label={label} action={() => {
            if (!active) return;
            if (hidden.has(guild.id)) hidden.delete(guild.id);
            else hidden.add(guild.id);
            refresh();
        }} />);
    });
    SelectedGuildStore.addChangeListener(refresh);
    document.head.append(style);
    return () => { active = false; remove(); SelectedGuildStore.removeChangeListener(refresh); style.remove(); };
}

// Display public link paths as plain text. Avoid inserting untrusted HTML into React's link.
function reveal(source: string) {
    const prefix = required(source.match(/id\*='([^']+)'/)?.[1]);
    const selector = '[id^="' + prefix + '-"] a[href]';
    const labels = new Map<HTMLAnchorElement, HTMLElement>();
    function update(a: HTMLAnchorElement) {
        const old = labels.get(a);
        if (old) { old.remove(); labels.delete(a); }
        if (!a.isConnected || !a.matches(selector) || a.protocol !== "https:" || a.username || a.password ||
            !a.textContent?.trim() || a.textContent.trim() === a.href) return;
        const tag = document.createElement("small");
        tag.dir = "ltr";
        tag.style.overflowWrap = "anywhere";
        tag.textContent = " (" + a.origin + a.pathname + ")";
        a.after(tag);
        labels.set(a, tag);
    }
    const observer = new MutationObserver(changes => {
        const dirty = new Set<HTMLAnchorElement>();
        for (const change of changes) {
            const target = change.target instanceof Element ? change.target : change.target.parentElement;
            const parent = target?.closest<HTMLAnchorElement>("a");
            if (parent) dirty.add(parent);
            for (const node of change.addedNodes) if (node instanceof Element) {
                if (node instanceof HTMLAnchorElement) dirty.add(node);
                node.querySelectorAll<HTMLAnchorElement>(selector).forEach(a => dirty.add(a));
            }
        }
        for (const a of labels.keys()) if (!a.isConnected) dirty.add(a);
        dirty.forEach(update);
    });
    document.querySelectorAll<HTMLAnchorElement>(selector).forEach(update);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["href"] });
    return () => { observer.disconnect(); for (const tag of labels.values()) tag.remove(); labels.clear(); };
}

export function activateAction(name: string, source: string): () => void {
    switch (name) {
        case "CopyImagePNG": return imageCopy(source);
        case "HideRoleBadges": return roleBadges(source);
        case "RevealURL": return reveal(source);
        case "SteamDBSearch": {
            const endpoint = required(source.match(/window\.open\('([^']+)'/)?.[1]);
            return textAction("message", "steamdb", () => {
                const text = window.getSelection()?.toString().trim();
                if (!text || text.length > 500) return;
                return ["Search on SteamDB", () => window.open(endpoint + encodeURIComponent(text), "_blank", "noopener,noreferrer")];
            });
        }
        case "CopyServerIcon": {
            const label = required(source.match(/label: "([^"]+)"/)?.[1]);
            return textAction("guild-context", "copy-icon", ({ guild }) => {
                const url = guild?.icon && guild.getIconURL?.();
                if (url && /^https:\/\/(?:cdn\.discordapp\.com|media\.discordapp\.net)\/icons\//.test(url)) return copied(label, url);
            });
        }
        case "CopyMentions": {
            const channel = required(source.match(/"(Copy Channel Mention)"/)?.[1]);
            const thread = required(source.match(/"(Copy Thread Mention)"/)?.[1]);
            const role = required(source.match(/"(Copy Role Mention)"/)?.[1]);
            const channels = textAction(["channel-context", "thread-context"], "mention-channel", ({ channel: c }) => {
                if (c?.guild_id && /^\d+$/.test(c.id) && !c.isCategory?.() && c.type !== 4)
                    return copied(c.isThread?.() ? thread : channel, "<#" + c.id + ">");
            });
            const roles = textAction("dev-context", "mention-role", ({ id }) => {
                const guildId = SelectedGuildStore.getGuildId();
                if (guildId && id !== guildId && /^\d+$/.test(id) && GuildRoleStore.getRole(guildId, id))
                    return copied(role, "<@&" + id + ">");
            });
            return () => { roles(); channels(); };
        }
        case "SelectionWordCount": {
            const id = required(source.match(/id="(vc-word-count)"/)?.[1]);
            return menu("message", (children, { message }) => {
                const selection = document.getSelection()?.toString().trim();
                const text = selection || message?.content || message?.messageSnapshots?.[0]?.message?.content;
                if (!text?.trim()) return;
                const words = text.trim().split(/\s+/).length;
                const chars = [...text].length;
                const label = (selection ? "Selection · " : "") + words + (words === 1 ? " word · " : " words · ") +
                    chars + (chars === 1 ? " character" : " characters");
                children.push(<Menu.MenuItem id={"hc-" + id} label={label} disabled />);
            });
        }
        default: throw Error("Unknown menu adapter");
    }
}
