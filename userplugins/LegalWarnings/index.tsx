// HexCord adaptation of Illegalcord · src/illegalcordplugins/legalWarnings/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
const settings=definePluginSettings({
    confirm:{type:OptionType.BOOLEAN,default:true,description:"Ask before enabling marked plugins from the library"}
});
function review(e:MouseEvent){
    if(!settings.store.confirm || !(e.target instanceof Element)) return;
    const card=e.target.closest('.pd-entry[data-enabled="false"]');
    if(!card || !e.target.closest('[role="switch"],input[type="checkbox"],label')) return;
    const note=card.querySelector(".pd-disclosure");
    if(!note || window.confirm((card.querySelector(".vc-addon-title")?.textContent || "Plugin")+" · "+note.textContent+" Enable?")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
}

export default definePlugin({
    name: "LegalWarnings",
    description: "Display usage reminders on patch and outgoing-message cards, with optional confirmation on enable.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy"],
    settings,
    start(){ document.documentElement.dataset.hcWarnings="true";document.addEventListener("click",review,true); },
    stop(){ delete document.documentElement.dataset.hcWarnings;document.removeEventListener("click",review,true); }
});
