// HexCord adaptation of Endcord · src/plugins/songLink.desktop/index.tsx
/*
 * Endcord, a Discord client mod
 * Copyright (c) 2025 nin0
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { useState } from "@webpack/common";

const pattern = /https:\/\/(?:(?:open|play)\.spotify\.com\/track\/[\w-]+|music\.youtube\.com\/watch\?v=[\w-]+|tidal\.com\/(?:browse\/)?track\/\d+|music\.apple\.com\/\w+\/album\/[\w%.-]+\/\d+(?:\?i=\d+)?)/g;
function Services({ url }: { url: string; }) {
    const [open, toggle] = useState(false);
    return <div>
        <Button onClick={() => toggle(!open)}>Listen on another service</Button>
        {open && <a href={"https://song.link/" + url} target="_blank" rel="noopener noreferrer"> Open this track on song.link ↗</a>}
    </div>;
}

export default definePlugin({
    name: "SongLink",
    description: "Open a track on another service through Songlink. The link is shared only on click.",
    authors: [{ name: "rootpoi and ewlle", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Chat", "Media"],
    dependencies: ["MessageAccessoriesAPI"],
    renderMessageAccessory({ message }) {
        if (!message?.content || message.content.includes("||")) return null;
        const links = Array.from(new Set<string>(message.content.match(pattern) ?? [])).slice(0, 3);
        return links.map(url => <Services key={url} url={url}/>);
    }
});
