// HexCord adaptation of Esharq · src/esharqplugins/MultiInstance/index.tsx
/*
 * Esharq, a Discord client mod
 * Copyright (c) 2026 LOSTSTR
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import type { PluginNative } from "@utils/types";
import { showToast, useState } from "@webpack/common";
const api=()=>VencordNative.pluginHelpers?.MultiInstance as PluginNative<typeof import("./native")>|undefined;
const settings=definePluginSettings({
    names:{type:OptionType.STRING,description:"Window labels separated by commas, up to three",default:"Work, Personal"}
});
function closeAll(){void api()?.closeAll().catch(()=>showToast({text:"Close secondary Discord windows manually."}));}
function Panel(){
    const [message,set]=useState("");
    async function run(label:string,close:boolean){
        try {
            const client=api();
            if(!client)return set("Desktop Discord required.");
            if(close&&!confirm("Close this temporary session and discard its local state?"))return;
            await client.windowAction(label,close);
            set(close?"Closed "+label:"Opened "+label);
        }catch{set("Could not control the window. Close unused sessions first.");}
    }
    return <><p>Sign in through Discord. Secondary windows have no plugins, downloads, popups, camera or microphone. Closing or disabling discards local session data.</p>
        {[...new Set(settings.store.names.split(",").map(n=>n.trim()).filter(Boolean))].slice(0,3).map(n=>
            <div key={n}><Button onClick={()=>run(n,false)}>Open {n}</Button><Button onClick={()=>run(n,true)}>Close {n}</Button></div>)}
        <p role="status">{message}</p></>;
}

export default definePlugin({
    name: "MultiInstance",
    description: "Open separately signed-in Discord web windows in temporary desktop sessions. Closing a window discards its session.",
    authors: [{ name: "LOSTSTR", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,stop:closeAll,flux:{LOGOUT:closeAll},
    settingsAboutComponent: () => isPluginEnabled("MultiInstance") ? <Panel/> : <p>Enable MultiInstance to use these controls.</p>
});
