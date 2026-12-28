// HexCord adaptation of TestCord · src/testcordplugins/fastPFP/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { preview, type PreviewProps, useBlob } from "../../prismdock/files11";
import { RestAPI, showToast, UserStore, useEffect, useRef, useState } from "@webpack/common";
function imageMime(file: PreviewProps["file"]) {
    return /png$/i.test(file.filename) ? "image/png" : /webp$/i.test(file.filename) ? "image/webp" : "image/jpeg";
}
function View({ data, file }: PreviewProps) {
    const url = useBlob(data, imageMime(file));
    const owner = useRef(UserStore.getCurrentUser()?.id).current;
    const [target, choose] = useState("");
    const [busy, setBusy] = useState(false);
    const mounted = useRef(false);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);
    async function apply() {
        if (!owner || busy || (target !== "avatar" && target !== "banner")) return;
        setBusy(true);
        try {
            const img = new Image();
            img.src = url;
            await img.decode();
            if (!mounted.current) return;
            const canvas = document.createElement("canvas");
            const scale = Math.min(1, 1500/Math.max(img.naturalWidth, img.naturalHeight));
            canvas.width = Math.round(img.naturalWidth * scale);
            canvas.height = Math.round(img.naturalHeight * scale);
            canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
            if (owner !== UserStore.getCurrentUser()?.id || !img.naturalWidth) return;
            await RestAPI.patch({ url: "/users/@me", body: { [target]: canvas.toDataURL("image/png") } });
            showToast({ text: "Profile updated." });
            choose("");
        } catch { showToast({ text: "Unable to update this profile image.", variant: "critical" }); }
        finally { setBusy(false); }
    }
    return <div>
        {url && <img alt="Profile image preview" src={url} style={{ maxWidth: "100%", maxHeight: 180 }}/>}
        <p>Discord may crop this image. Your current profile image will be replaced.</p>
        <Button disabled={busy} onClick={() => choose("avatar")}>Avatar</Button>
        <Button disabled={busy} onClick={() => choose("banner")}>Banner</Button>
        {target && <Button disabled={busy} onClick={apply}>Confirm {target} change</Button>}
    </div>;
}

export default definePlugin({
    name: "FastPFP",
    description: "Preview an attached image and confirm a Discord avatar or banner update.",
    authors: [{ name: "Unknown", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media", "Chat"],
    dependencies: ["MessageAccessoriesAPI"],
    ...preview("Use on profile", /\.(png|jpe?g|webp)$/i, 8192 * 1024, View)
});
