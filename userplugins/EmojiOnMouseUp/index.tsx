// HexCord adaptation of OpenCord · src/testcordplugins/emojiOnMouseUp/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 sadan
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "@utils/types";

let pressed = false;
function reset() { pressed = false; }

export default definePlugin({
    name: "EmojiOnMouseUp",
    description: "Sends the emoji you are hovering when you take your mouse button up.",
    tags: ["Emotes", "Utility"],
    authors: [{ name: "x2b", id: 0n }],
    down(event: React.MouseEvent) {
        if (event.button === 0) pressed = true;
    },
    up(event: React.MouseEvent, select?: (e: React.MouseEvent) => void) {
        if (pressed && event.button === 0) select?.(event);
        pressed = false;
    },
    start() {
        window.addEventListener("mouseup", reset);
        window.addEventListener("blur", reset);
    },
    stop() {
        reset();
        window.removeEventListener("mouseup", reset);
        window.removeEventListener("blur", reset);
    },
    patches: [
        {
            find: ".customItem;",
            replacement: {
                match: /onClick:(\i\?void 0:\i)/,
                replace: "onMouseDown:$self.down,onMouseUp:e=>$self.up(e,$1),onClick:e=>{if(!e.detail)($1)?.(e)}"
            }
        }
    ]
});
