// HexCord adaptation of TestCord · src/testcordplugins/orchestratorAPI/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { useState } from "@webpack/common";
import { scope } from "../ArgonCoreAPI";
import { runtime } from "../../prismdock/orchestration";
const settings=definePluginSettings({
    menus:{type:OptionType.BOOLEAN,default:true,description:"Pause a failing menu callback after three consecutive errors in that menu"},
    batch:{type:OptionType.BOOLEAN,default:true,description:"Combine repeated StaffDetector and OrbolayBridge voice roster refreshes for 80 ms"}
});
let resources:ReturnType<typeof scope>|undefined;
function Panel(){
    const [,redraw]=useState(0);
    return <><p>{runtime.skipped} repeated redraws avoided · {runtime.paused()} paused menu callbacks</p>
        <Button onClick={()=>redraw(x=>x+1)}>Refresh totals</Button>
        <Button onClick={()=>{runtime.reset();redraw(x=>x+1);}}>Retry paused callbacks</Button></>;
}

export default definePlugin({
    name: "OrchestratorAPI",
    description: "Pause repeatedly failing context menu patches and batch redundant roster redraws. Inspect and reset local failure counters.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Developers"],
    dependencies:["ArgonCoreAPI"],settings,
    start(){
        resources=scope("OrchestratorAPI");
        runtime.options=()=>settings.store;
        resources.track(()=>runtime.stop());
    },
    stop(){resources?.close();resources=undefined;},
    settingsAboutComponent: () => isPluginEnabled("OrchestratorAPI") ? <Panel/> : <p>Enable OrchestratorAPI to use these controls.</p>
});
