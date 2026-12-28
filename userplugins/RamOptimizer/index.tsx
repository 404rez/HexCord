// HexCord adaptation of Illegalcord · src/illegalcordplugins/RamOptimizer.desktop/index.ts
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import type { PluginNative } from "@utils/types";
import { showToast, useState } from "@webpack/common";
const api=()=>VencordNative.pluginHelpers?.RamOptimizer as PluginNative<typeof import("./native")>|undefined;
import { findStore } from "@webpack";
import { RTCConnectionStore, ApplicationStreamingStore, SelectedChannelStore } from "@webpack/common";
function busy(){
    return !!SelectedChannelStore.getVoiceChannelId() || RTCConnectionStore.getState()!=="DISCONNECTED" ||
        (findStore("IncomingCallStore") as {hasIncomingCalls?():boolean}|null)?.hasIncomingCalls?.() || !!ApplicationStreamingStore.getCurrentUserActiveStream();
}
const settings=definePluginSettings({
    automatic:{type:OptionType.BOOLEAN,default:true,description:"Check memory when hidden for at least one minute"},
    minimum:{type:OptionType.NUMBER,min:256,max:8192,default:768,description:"Minimum Discord memory in MiB"},
    free:{type:OptionType.NUMBER,min:1,max:50,default:15,description:"Maximum percentage of available system memory"}
});
let timer:ReturnType<typeof setInterval>|undefined;
let active=false;
function schedule(){
    clearInterval(timer);
    if(!active||!document.hidden||!api())return;
    timer=setInterval(async()=>{
        try{
            if(!active||busy()||!settings.store.automatic||!document.hidden)return;
            await api()?.release(false,settings.store.minimum,settings.store.free);}
        catch{clearInterval(timer);showToast({text:"Automatic memory cleanup unavailable."});}
    },60000);
}
function Panel(){
    const [status,set]=useState("");
    async function run(clean:boolean){
        try{
            const client=api();
            if(!client)return set("Desktop Discord required.");
            if(clean){
                if(!active||busy())return set("Paused during calls or streaming.");
                await client.release(true,0,0);
            }
            const m=await client.snapshot();
            set((clean?"Released cached resources. ":"")+m.used+" MiB in Discord · "+m.free+"% system memory available");
        }catch{set("Desktop memory API unavailable.");}
    }
    return <><Button onClick={()=>run(false)}>Measure memory</Button><Button onClick={()=>run(true)}>Release cached resources</Button><p role="status">{status}</p></>;
}

export default definePlugin({
    name: "RamOptimizer",
    description: "Release cached renderer resources on desktop under memory pressure when Discord is hidden and no call or stream is active.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    start(){active=true;document.addEventListener("visibilitychange",schedule);schedule();},
    stop(){active=false;document.removeEventListener("visibilitychange",schedule);clearInterval(timer);},
    settingsAboutComponent: () => isPluginEnabled("RamOptimizer") ? <Panel/> : <p>Enable RamOptimizer to use these controls.</p>
});
