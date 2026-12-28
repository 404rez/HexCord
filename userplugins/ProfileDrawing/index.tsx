// HexCord port of nightcord / src/nightcordplugins/profileDrawing/index.tsx
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { saveFile } from "@utils/web";
import { Modal, UserStore, closeModal, openModal, useEffect, useRef, useState, useStateFromStores } from "@webpack/common";

const key = "hc-profile-art";
export function point(c: HTMLCanvasElement, x: number, y: number) {
    const rect = c.getBoundingClientRect();
    return [(x - rect.left) * c.width / rect.width, (y - rect.top) * c.height / rect.height] as const;
}
function Pad({ id }: { id: string; }) {
    const c = useRef<HTMLCanvasElement>(null);
    const undo = useRef<ImageData[]>([]);
    const pointer = useRef<number | undefined>(undefined);
    const [color, paint] = useState("#a4f5d9");
    const [size, set] = useState(8);
    function reset() {
        const ctx = c.current?.getContext("2d");
        const user = UserStore.getCurrentUser();
        if (!ctx || user?.id !== id) return;
        ctx.fillStyle = "#191a20";
        ctx.fillRect(0,0,800,540);
        ctx.fillStyle = "#47495b";
        ctx.fillRect(0,0,800,160);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 34px sans-serif";
        ctx.fillText(user.globalName || user.username, 32, 215, 730);
        ctx.font = "24px sans-serif";
        ctx.fillText("@" + user.username, 32, 259, 730);
        undo.current = [];
    }
    useEffect(reset, [id]);
    return <div>
        <canvas aria-label="Profile sketch" ref={c} width={800} height={540} style={{ width: "100%", touchAction: "none", cursor: "crosshair" }}
            onPointerDown={e => {
                if (e.button !== 0 || !e.isPrimary) return;
                const canvas = e.currentTarget;
                const ctx = canvas.getContext("2d");
                if (!ctx) return;
                undo.current.push(ctx.getImageData(0,0,800,540));
                if (undo.current.length > 8) undo.current.shift();
                pointer.current = e.pointerId;
                canvas.setPointerCapture(e.pointerId);
                const [x,y] = point(canvas, e.clientX,e.clientY);
                ctx.lineCap = ctx.lineJoin = "round";
                ctx.lineWidth = size;
                ctx.strokeStyle = color;
                ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x + 0.01,y); ctx.stroke();
            }}
            onPointerMove={e => {
                if (pointer.current !== e.pointerId) return;
                const ctx = e.currentTarget.getContext("2d");
                ctx?.lineTo(...point(e.currentTarget, e.clientX,e.clientY)); ctx?.stroke();
            }}
            onLostPointerCapture={() => { pointer.current = undefined; }}/>
        <input aria-label="Brush color" type="color" value={color} onChange={e => paint(e.target.value)}/>
        <input aria-label="Brush width" type="range" min={1} max={60} value={size} onChange={e => set(+e.target.value)}/>
        <Button variant="secondary" onClick={() => {
            const last = undo.current.pop();
            if (last) c.current?.getContext("2d")?.putImageData(last,0,0);
        }}>Undo</Button>
        <Button variant="secondary" onClick={reset}>Clear</Button>
        <Button onClick={() => c.current?.toBlob(blob => {
            if (blob && c.current && UserStore.getCurrentUser()?.id === id)
                saveFile(new File([blob], "profile-sketch.png", { type: "image/png" }));
        })}>Save PNG</Button>
    </div>;
}
function Panel() {
    const id = useStateFromStores([UserStore], () => UserStore.getCurrentUser()?.id);
    return id ? <Pad key={id} id={id}/> : null;
}
function open() { openModal(props => <Modal {...props} title="Profile sketch"><Panel/></Modal>, { modalKey: key }); }

export default definePlugin({
    name: "ProfileDrawing",
    description: "Sketch on a local card of your profile using adjustable brushes. Undo, clear or save a PNG.",
    authors: [{ name: "Nightcord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    toolboxActions: { "Draw on my profile card": open },
    stop() { closeModal(key); }
});
