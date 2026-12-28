// HexCord adaptation of Endcord · src/plugins/pandaVisits/index.tsx
/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 rootpoi and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { showToast } from "@webpack/common";
const settings = definePluginSettings({
    minutes: { type:OptionType.NUMBER, min:1, max:120, default:12, description:"Minimum minutes between visits" },
    count: { type:OptionType.CUSTOM, default:0 },
    golden: { type:OptionType.CUSTOM, default:0 }
});
let timer: ReturnType<typeof setTimeout>;
let visitor: HTMLButtonElement | undefined;
function leave() { visitor?.remove(); visitor = undefined; }
function visit() {
    leave();
    if (document.hidden || document.fullscreenElement || !document.hasFocus()) return;
    const rare = Math.random() < 1/40;
    const b = visitor = document.createElement("button");
    b.textContent = rare ? "✨🐼" : "🐼";
    b.ariaLabel = rare ? "Catch golden panda" : "Catch panda";
    b.style.cssText = "position:fixed;bottom:15px;left:45vw;font-size:34px;cursor:pointer;z-index:999";
    b.onclick = () => {
        if (rare) settings.store.golden++;
        settings.store.count++;
        showToast({ text: "Pandas caught · " + settings.store.count + " including " + settings.store.golden + " golden" });
        leave();
    };
    document.body.append(b);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("reduce-motion");
    const animation = b.animate(still ? [{opacity:1},{opacity:1}] : [
        {transform:"translateX(-44vw)"}, {transform:"translateX(0) rotate(360deg)"}, {transform:"translateX(53vw) rotate(720deg)"}
    ], 11000);
    animation.onfinish = () => b.remove();
}
function schedule() {
    timer = setTimeout(()=>{ visit(); schedule(); }, Math.max(1,settings.store.minutes || 12)*(1+Math.random())*60000);
}

export default definePlugin({
    name: "PandaVisits",
    description: "Catch visiting pandas along the bottom of the window and track rare golden catches.",
    authors: [{ name: "rootpoi", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    toolboxActions: { "Invite panda": visit },
    start: schedule, stop() { clearTimeout(timer); leave(); }
});
