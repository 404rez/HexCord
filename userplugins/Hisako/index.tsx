// HexCord adaptation of OpenCord · src/illegalcordplugins/Hisako's Optimizations/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { findAll } from "@webpack";
type Springs={skipAnimation?: boolean; assign(options:{skipAnimation:boolean}):void};
const saved=new Map<Springs,boolean>();
function apply(){
    for(const entry of findAll(m=>m?.Springs && typeof m.Globals?.assign==="function")){
        const globals=entry.Globals as Springs;
        if(saved.has(globals)) continue;
        const prior=globals.skipAnimation ?? matchMedia("(prefers-reduced-motion: reduce)").matches;
        try {
            globals.assign({skipAnimation:true});
            saved.set(globals,prior);
        } catch(error) { console.warn("[Hisako] Spring settings unavailable",error); }
    }
}

export default definePlugin({
    name: "Hisako",
    description: "Skip Discord spring animations independently of CSS transitions and restore each prior motion preference on disable.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Accessibility"],
    start:apply,
    toolboxActions:{"Apply to newly loaded springs":apply},
    stop(){
        for(const [globals,skipAnimation] of saved) {
            try { globals.assign({skipAnimation}); }
            catch(error) { console.warn("[Hisako] Could not restore spring settings",error); }
        }
        saved.clear();
    }
});
