// HexCord adaptation of TestCord · src/testcordplugins/Wakatime/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import type { PluginNative } from "@utils/types";
import { TextInput, showToast, useState } from "@webpack/common";
const api=()=>VencordNative.pluginHelpers?.Wakatime as PluginNative<typeof import("./native")>|undefined;
const settings=definePluginSettings({
    machine:{type:OptionType.STRING,description:"Optional machine label",default:""},
    project:{type:OptionType.STRING,description:"Project label",default:"Discord"}
});
let timer:ReturnType<typeof setInterval>|undefined;
let generation=0;
function disconnect(){
    generation++;
    if(timer!==undefined) void api()?.cancel().catch(()=>showToast({text:"Could not cancel WakaTime request"}));
    clearInterval(timer);timer=undefined;
}
function Panel(){
    const [key,set]=useState("");
    const [status,notify]=useState(timer!==undefined?"Connected":"Disconnected");
    function start(){
        const client=api();
        if(!client || !isPluginEnabled("Wakatime")) return notify("Desktop only");
        disconnect();
        const token=generation;
        const pulse=async()=>{
            if(!document.hasFocus() || document.hidden || token!==generation) return;
            try{
                await client.heartbeat(key,settings.store.machine,settings.store.project);
                if(token===generation) notify("Last heartbeat · "+new Date().toLocaleTimeString());
            }catch{
                if(token===generation){disconnect();notify("WakaTime disconnected");showToast({text:"WakaTime heartbeat failed."});}
            }
        };
        timer=setInterval(pulse,120000);set("");notify("Connected");void pulse();
    }
    return <><p>While Discord is focused, sends an app heartbeat every two minutes. No chat or server names are included.</p>
        <TextInput aria-label="WakaTime API key" placeholder="Session API key" type="password" value={key} onChange={set}/>
        <Button disabled={!/^waka_[a-z0-9_-]+$/i.test(key)} onClick={start}>Connect</Button>
        <Button onClick={()=>{disconnect();notify("Disconnected");}}>Disconnect</Button>
        <p role="status">{status}</p></>;
}

export default definePlugin({
    name: "Wakatime",
    description: "Log active Discord time as WakaTime app activity. Requires an explicit connection for this desktop session.",
    authors: [{ name: "Neon and thororen", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Developers"],
    settings,stop:disconnect,flux:{LOGOUT:disconnect},
    settingsAboutComponent: () => isPluginEnabled("Wakatime") ? <Panel/> : <p>Enable Wakatime to use these controls.</p>
});
