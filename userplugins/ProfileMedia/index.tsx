/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Kittycord · src/kittycordplugins/profileMedia/index.tsx
import definePlugin from "@utils/types";
import { NavContextMenuPatchCallback } from "@api/ContextMenu";
import { openImageModal } from "@utils/discord";
import { saveFile } from "@utils/web";
import { IconUtils, Menu, showToast, UserProfileStore } from "@webpack/common";

let request: AbortController | undefined;
export function valid(url?: string) {
    return !!url && /^https:\/\/cdn\.discordapp\.com\/(?:avatars|embed\/avatars|banners)\/[\w/.-]+\.(?:gif|webp|png|jpe?g)(?:\?[\w=&-]+)?$/i.test(url);
}
async function download(url: string, id: string, kind: string) {
    if (!valid(url)) return;
    request?.abort();
    const current = request = new AbortController();
    try {
        const res = await fetch(url, { signal: current.signal, credentials: "omit", redirect: "error", referrerPolicy: "no-referrer" });
        if (!res.ok) throw Error(String(res.status));
        const blob = await res.blob();
        if (!/^image\/(png|gif|webp|jpeg)$/i.test(blob.type)) throw Error("Unexpected file type");
        if (!current.signal.aborted) saveFile(new File([blob], kind + "_" + id + "." + blob.type.slice(6)));
    } catch {
        if (!current.signal.aborted) showToast({ text: "Could not download profile media.", variant: "critical" });
    } finally {
        if (request === current) request = undefined;
    }
}
const menu: NavContextMenuPatchCallback = (children, { user }) => {
    if (!user?.id) return;
    const banner = UserProfileStore.getUserProfile(user.id)?.banner;
    const images = [
        ["Avatar", IconUtils.getUserAvatarURL(user, true, 4096)],
        ["Banner", banner && IconUtils.getUserBannerURL({ id: user.id, banner, canAnimate: true, size: 4096 })]
    ] as const;
    const items = images.flatMap(([kind, url]) => !url || !valid(url) ? [] : [
        <Menu.MenuItem key={kind} id={"hc-view-" + kind} label={"View " + kind} action={() => openImageModal({ url, original: url, width: 720 })}/>,
        <Menu.MenuItem key={"save-" + kind} id={"hc-save-" + kind} label={"Save " + kind} action={() => download(url, user.id, kind)}/>
    ]);
    if (items.length) children.push(<Menu.MenuItem id="hc-profile-media" label="Profile media">{items}</Menu.MenuItem>);
};

export default definePlugin({
    name: "ProfileMedia",
    description: "View or save full-resolution avatars and cached banners from user menus.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media", "Utility"],
    dependencies: ["DynamicImageModalAPI"],
    contextMenus: { "user-context": menu, "user-profile-actions": menu },
    stop() { request?.abort(); request = undefined; }
});
