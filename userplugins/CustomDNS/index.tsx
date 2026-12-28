// HexCord adaptation of Illegalcord · src/illegalcordplugins/CustomDNS/index.tsx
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
const api=()=>VencordNative.pluginHelpers?.CustomDNS as PluginNative<typeof import("./native")>|undefined;
import { ApplicationStreamingStore, SelectedChannelStore } from "@webpack/common";
const settings=definePluginSettings({
    provider:{type:OptionType.SELECT,description:"Resolver for the next session",options:[
        {label:"Quad9",value:"quad9",default:true},{label:"DNS.SB",value:"sb"},
        {label:"Mullvad",value:"mullvad"},{label:"Mullvad Adblock",value:"adblock"},
        {label:"Mullvad Base",value:"base"},{label:"Mullvad Extended",value:"extended"},
        {label:"Mullvad Family",value:"family"},{label:"Mullvad All",value:"all"},
        {label:"Custom HTTPS",value:"custom"}]},
    url:{type:OptionType.STRING,description:"Custom DoH address without credentials or query",default:""}
});
function reset(){void api()?.reset().catch(()=>showToast({text:"Restart Discord to reset DNS."}));}
function Panel(){
    const [status,set]=useState("");
    async function apply(clear=false){
        try {
            const client=api();
            if(!client)return set("Desktop Discord required.");
            if(clear){await client.reset();return set("Restored Electron defaults.");}
            if(SelectedChannelStore.getVoiceChannelId()||ApplicationStreamingStore.getCurrentUserActiveStream())
                return set("Leave calls and streams before changing DNS.");
            if(!confirm("Replace DNS for all Discord windows until reset or exit? An unreachable resolver can interrupt connections.")) return;
            set("Using "+await client.apply(settings.store.provider,settings.store.url));
        }catch{set("Could not change DNS. Check the HTTPS address and desktop support.");}
    }
    return <><p>Only apply if no other resolver plugin is active. Reset restores Electron defaults. Existing connections stay open.</p>
        <Button onClick={()=>apply()}>Apply for this session</Button>
        <Button onClick={()=>apply(true)}>Reset DNS</Button><p role="status">{status}</p></>;
}

export default definePlugin({
    name: "CustomDNS",
    description: "Use DNS over HTTPS for this desktop Discord process until reset, disable or exit.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy"],
    settings,stop:reset,flux:{LOGOUT:reset},
    settingsAboutComponent: () => isPluginEnabled("CustomDNS") ? <Panel/> : <p>Enable CustomDNS to use these controls.</p>
});
