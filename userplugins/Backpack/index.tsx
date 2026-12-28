/*
 * Kittycord adaptation for HexCord
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { ChatBarButton } from "@api/ChatButtons";
import { FolderIcon } from "@components/Icons";
import { useState } from "@webpack/common";
import definePlugin from "@utils/types";

let style: HTMLStyleElement | undefined;
const marker = "hc-packed";
function Pack() {
    const [closed, set] = useState(document.body.classList.contains(marker));
    return <ChatBarButton tooltip={closed ? "Show plugin buttons" : "Pack plugin buttons"} onClick={() => {
        set(document.body.classList.toggle(marker));
    }}>
        <span className="hc-backpack"><FolderIcon width={20} height={20} /></span>
    </ChatBarButton>;
}

export default definePlugin({
    name: "Backpack",
    description: "Collapse and restore chat-bar plugin buttons with a single composer control.",
    authors: [{ name: "Kittycord", id: 0n }],
    tags: ["Utility", "Servers"],
    dependencies: ["ChatInputButtonAPI"],
    chatBarButton: { icon: FolderIcon, render: ({ isMainChat }) => isMainChat ? <Pack /> : null },
    start() {
        style = document.createElement("style");
        style.textContent = ".hc-packed :has(> .vc-chatbar-button .hc-backpack) > .vc-chatbar-button:not(:has(.hc-backpack)){display:none!important}";
        document.head.append(style);
    },
    toolboxActions: { "Unpack plugin buttons": () => document.body.classList.remove(marker) },
    stop() {
        document.body.classList.remove(marker);
        style?.remove();
        style = undefined;
    }
});
