// HexCord adaptation of Illegalcord · src/illegalcordplugins/DiscordCleaner.desktop/index.tsx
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
const api=()=>VencordNative.pluginHelpers?.DiscordCleaner as PluginNative<typeof import("./native")>|undefined;
import { findStore } from "@webpack";
import { RTCConnectionStore, ApplicationStreamingStore, SelectedChannelStore } from "@webpack/common";
function busy(){
    return !!SelectedChannelStore.getVoiceChannelId() || RTCConnectionStore.getState()!=="DISCONNECTED" ||
        (findStore("IncomingCallStore") as {hasIncomingCalls?():boolean}|null)?.hasIncomingCalls?.() || !!ApplicationStreamingStore.getCurrentUserActiveStream();
}
const settings=definePluginSettings({
    http:{type:OptionType.BOOLEAN,default:false,description:"Also clear downloaded HTTP resources"},
    daily:{type:OptionType.BOOLEAN,default:false,description:"Clean at most once a day while hidden and outside calls"},
    last:{type:OptionType.CUSTOM,default:0}
});
let timer:ReturnType<typeof setInterval>|undefined;
let running=false;
async function clean(manual:boolean){
    if(!isPluginEnabled("DiscordCleaner")||running)return;
    try{
        const client=api();
        if(!client||busy()){
            if(manual)showToast({text:"Desktop required. Cleanup pauses during calls and streams."});
            return;
        }
        if(!manual&&(!settings.store.daily||!document.hidden||Date.now()-settings.store.last<86400000))return;
        if(manual&&!confirm("Clear compiled script cache"+(settings.store.http?" and HTTP cache":"")+"? Reloads may be slower."))return;
        running=true;
        await client.clean(settings.store.http);
        settings.store.last=Date.now();
        if(manual)showToast({text:"Cache cleanup completed."});
    }catch{showToast({text:"Could not clear selected caches."});}finally{running=false;}
}
function Panel(){return <Button onClick={()=>clean(true)}>Review cleanup</Button>;}

export default definePlugin({
    name: "DiscordCleaner",
    description: "Clear compiled script caches on demand or on a daily idle schedule, with optional HTTP cache cleanup.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    start(){if(api())timer=setInterval(()=>void clean(false),900000);},
    stop(){clearInterval(timer);},
    settingsAboutComponent: () => isPluginEnabled("DiscordCleaner") ? <Panel/> : <p>Enable DiscordCleaner to use these controls.</p>
});
