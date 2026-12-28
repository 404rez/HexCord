// HexCord port of Kittycord / src/kittycordplugins/inviteFriend/index.tsx
/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { ChannelStore, DraftType, Menu, Modal, SelectedChannelStore, UploadHandler, UserStore, closeModal, openModal, showToast, useEffect, useRef, useState } from "@webpack/common";

const key = "hc-invite-card";
const url = "https://github.com/404rez/PrismDock";
export function recipient() {
    const c = ChannelStore.getChannel(SelectedChannelStore.getChannelId());
    if (c?.type !== 1) return;
    const user = UserStore.getUser(c.recipients[0]);
    if (user && !user.bot) return user;
}
function open() {
    const friend = recipient();
    const owner = UserStore.getCurrentUser()?.id;
    const channel = SelectedChannelStore.getChannelId();
    if (!friend || !owner) return showToast({ text: "Open a one-to-one DM first." });
    const name = friend.globalName || friend.username;
    function Panel() {
        const [text, edit] = useState("Try my Discord setup with HexCord");
        const canvas = useRef<HTMLCanvasElement>(null);
        useEffect(() => {
            const ctx = canvas.current?.getContext("2d");
            if (!ctx) return;
            ctx.fillStyle = "#101114"; ctx.fillRect(0,0,900,360);
            ctx.fillStyle = "#fff1df"; ctx.font = "bold 45px sans-serif"; ctx.fillText("✻ HexCord",48,84);
            ctx.font = "36px sans-serif"; ctx.fillText("Hi " + name + "!",48,162,804);
            ctx.font = "28px sans-serif"; ctx.fillText(text,48,220,804);
            ctx.fillStyle = "#cacdd5"; ctx.font = "24px sans-serif"; ctx.fillText(url,48,302,804);
        }, [text]);
        return <div>
            <canvas ref={canvas} width={900} height={360} style={{ width: "100%" }}/>
            <input aria-label="Invitation message" value={text} maxLength={70} onChange={e => edit(e.target.value)}/>
            <Button onClick={() => canvas.current?.toBlob(blob => {
                if (!canvas.current || !blob || owner !== UserStore.getCurrentUser()?.id ||
                    channel !== SelectedChannelStore.getChannelId() || recipient()?.id !== friend?.id) return;
                closeModal(key);
                UploadHandler.promptToUpload([new File([blob], "HexCord-invite.png", { type: "image/png" })],
                    ChannelStore.getChannel(channel), DraftType.ChannelMessage);
            })}>Preview in DM</Button>
        </div>;
    }
    openModal(props => <Modal {...props} title={"Invite " + name}><Panel/></Modal>, { modalKey: key });
}

export default definePlugin({
    name: "InviteFriend",
    description: "Create a personalized HexCord invitation card and open Discord's upload preview in your current DM.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Friends"],
    toolboxActions: { "Make a HexCord invitation": open },
    contextMenus: { "user-context"(items, { user }) {
        if (user && recipient()?.id === user.id) items.push(<Menu.MenuItem id={key} label="Invite to HexCord…" action={open}/>);
    } },
    stop() { closeModal(key); }
});
