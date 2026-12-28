// HexCord port of Kittycord / src/kittycordplugins/showOff/index.tsx
/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { Settings } from "@api/Settings";
import { saveFile } from "@utils/web";
import { Modal, UserStore, closeModal, openModal, useEffect, useRef, useState, useStateFromStores } from "@webpack/common";

const key = "hc-show-card";
export function palette(value?: string) { return value && /^#[0-9a-f]{6}$/i.test(value) ? value : "#efe5d6"; }
function Card() {
    const ref = useRef<HTMLCanvasElement>(null);
    const user = useStateFromStores([UserStore], () => UserStore.getCurrentUser());
    const [badge, toggle] = useState(true);
    const [ready, done] = useState(false);
    useEffect(() => {
        if (!user || !ref.current) return;
        const ctx = ref.current.getContext("2d");
        if (!ctx) return;
        done(false);
        const look = isPluginEnabled("NameStyleChanger") ? Settings.plugins.NameStyleChanger : undefined;
        const symbol = badge && isPluginEnabled("CustomBadges") ? Settings.plugins.CustomBadges : undefined;
        ctx.fillStyle = "#191a20"; ctx.fillRect(0,0,840,320);
        ctx.fillStyle = palette(look?.color); ctx.fillRect(0,0,12,320);
        ctx.font = "bold 46px sans-serif"; ctx.fillText(user.globalName || user.username, 260,105,535);
        ctx.fillStyle = "#e0e0e0"; ctx.font = "26px sans-serif"; ctx.fillText("@" + user.username,260,150,535);
        if (symbol) ctx.fillText([symbol.emoji, symbol.title].join(" "),260,208,535);
        ctx.font = "bold 18px sans-serif"; ctx.fillText("HEXCORD  ·  LOCAL PROFILE",260,272);
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
            ctx.save(); ctx.beginPath(); ctx.arc(135,160,91,0,2 * Math.PI); ctx.clip();
            ctx.drawImage(img,44,69,182,182); ctx.restore(); done(true);
        };
        img.onerror = () => { ctx.font = "68px sans-serif"; ctx.fillText(user.username[0],110,180); done(true); };
        img.src = user.getAvatarURL(undefined,256);
        return () => { img.onload = img.onerror = null; };
    }, [user, badge]);
    return <div>
        <canvas aria-label="Profile preview" ref={ref} width={840} height={320} style={{ width: "100%" }}/>
        <label><input type="checkbox" checked={badge} onChange={e => toggle(e.target.checked)}/>Include CustomBadges if enabled</label>
        <Button disabled={!ready} onClick={() => ref.current?.toBlob(blob => {
            if (blob && ref.current && user?.id === UserStore.getCurrentUser()?.id)
                saveFile(new File([blob], "HexCord-profile.png", { type: "image/png" }));
        })}>Save PNG</Button>
    </div>;
}

export default definePlugin({
    name: "ShowOff",
    description: "Preview and export a PNG of your own avatar, styled display name and local badge.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    toolboxActions: { "Preview my profile card"() {
        openModal(props => <Modal {...props} title="Share my look"><Card/></Modal>, { modalKey: key });
    } },
    stop() { closeModal(key); }
});
