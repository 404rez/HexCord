// HexCord adaptation of OpenCord · src/testcordplugins/contextMenuSelectFix/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "@utils/types";


export default definePlugin({
    name: "ContextMenuSelectFix",
    description: "Releasing right click when hovering over a context menu entry selects it, bringing the behaviour in line with other apps",
    tags: ["Utility", "Appearance"],
    authors: [{ name: "x2b", id: 0n }],
    pointerUpEventHandler(e: PointerEvent) {
        if (e.button !== 2 || !(e.target instanceof Element)) return;
        const item = e.target.closest<HTMLElement>('[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"]');
        if (item?.closest('[class*="danger" i], [class*="destructive" i]')) return;
        if (item?.closest('[role="menu"]') && !item.matches('[aria-disabled="true"],[aria-haspopup="menu"]'))
            item.click();
    },
    start() {
        document.body.addEventListener("pointerup", this.pointerUpEventHandler);
    },
    stop() {
        document.body.removeEventListener("pointerup", this.pointerUpEventHandler);
    }
});
