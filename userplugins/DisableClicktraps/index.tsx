// HexCord adaptation of TestCord · src/testcordplugins/DisableClicktraps/index.ts
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";


export default definePlugin({
    name: "DisableClicktraps",
    description: "Allow clicks through menu click traps while retaining modal scrims and keyboard focus guards.",
    authors: [{ name: "RoScripter999", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Accessibility"],
    patches:[{
        find:'left,"Missing left"',
        replacement:{
            match:/clickTrap:(\w+)=!1([\s\S]{0,1600}?\[\w+\.\w+\]:)\1\b/,
            replace:"clickTrap:$1=!1$2!1"
        }
    }]
});
