// HexCord adaptation of TestCord · src/testcordplugins/testfetch/index.ts
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { Settings } from "@api/Settings";
import { copyWithToast } from "@utils/discord";
import Plugins from "~plugins";
function Panel() {
    const list = Object.keys(Plugins);
    const report = [
        "HexCord 1.2 · " + (IS_WEB ? "Browser" : "Desktop"),
        "Platform " + navigator.platform,
        "Logical CPUs " + navigator.hardwareConcurrency,
        "Viewport " + innerWidth + " × " + innerHeight + " at " + devicePixelRatio + "×",
        "Plugins " + list.filter(k => Settings.plugins[k]?.enabled).length + " enabled of " + list.length,
        "Renderer uptime " + Math.floor(performance.now()/60000) + " minutes",
        "Stylesheets " + document.styleSheets.length,
        "Pending start or restart · " + (list.filter(k=>Settings.plugins[k]?.enabled && !Plugins[k].started).join(", ") || "none"),
        "Missing dependencies · " + (list.flatMap(k=>Plugins[k].dependencies?.filter(dep=>!Plugins[dep]).map(dep=>k+" requires "+dep) ?? []).join(", ") || "none"),
        "Storage API · " + (typeof indexedDB === "undefined" ? "unavailable" : "present"),
        "Web Crypto API · " + (crypto.subtle ? "present" : "unavailable")
    ].join("\n");
    return <><pre>{report}</pre><Button onClick={() => copyWithToast(report)}>Copy report</Button></>;
}

export default definePlugin({
    name: "TestFetch",
    description: "Preview and copy a diagnostic summary without account data or message contents.",
    authors: [{ name: "x2b and sirphantom89", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Developers"],
    settingsAboutComponent:()=>isPluginEnabled("TestFetch") ? <Panel/> : <p>Enable the plugin to use these controls.</p>,
});
