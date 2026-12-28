// HexCord adaptation of TestCord · src/testcordplugins/EasyMusic/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { closeModal, Modal, openModal, useEffect, useState } from "@webpack/common";
import type { RenderModalProps } from "@vencord/discord-types";
const key = "hc-easy-player";
function Player(props: RenderModalProps) {
    const [files, choose] = useState<File[]>([]);
    const [index, select] = useState(0);
    const [repeat, loop] = useState(false);
    const [url, setUrl] = useState("");
    const current = files[index];
    useEffect(() => {
        if (!current) return;
        const src = URL.createObjectURL(current);
        setUrl(src);
        return () => URL.revokeObjectURL(src);
    }, [current]);
    return <Modal {...props} title="Local playlist" size="md">
        <input aria-label="Select audio files" type="file" accept="audio/*" multiple onChange={event => {
            choose(Array.from(event.target.files ?? []).filter(f => f.type.startsWith("audio/")));
            select(0);
        }}/>
        {current && <div>
            <p>{current.name}</p>
            <audio src={url || undefined} controls autoPlay onEnded={() => {
                if (index + 1 < files.length || repeat) select((index + 1) % files.length);
            }} loop={repeat && files.length === 1}/>
            <div><Button disabled={!index} onClick={() => select(index-1)}>Previous</Button>
                <Button disabled={index+1 >= files.length} onClick={() => select(index+1)}>Next</Button>
                <Button aria-pressed={repeat} onClick={() => loop(!repeat)}>Repeat {repeat ? "on" : "off"}</Button></div>
        </div>}
        {files.map((f,i) => <p key={i}><Button onClick={() => select(i)}>{i+1}. {f.name}</Button></p>)}
    </Modal>;
}
function open() { openModal(props => <Player {...props}/>, { modalKey: key }); }

export default definePlugin({
    name: "EasyMusic",
    description: "Play an ordered local playlist with previous, next and repeat controls from the toolbox.",
    authors: [{ name: "Vencipher", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    toolboxActions: { "Local playlist": open },
    settingsAboutComponent: () => <Button disabled={!isPluginEnabled("EasyMusic")} onClick={open}>Open player</Button>,
    stop() { closeModal(key); }
});
