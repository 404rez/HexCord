// HexCord adaptation of Equicord · src/equicordplugins/steamStatusSync/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { showToast } from "@webpack/common";
const values=["online","away","invisible","offline","none"] as const;
type Target=typeof values[number];
const option=(description:string,initial:Target)=>({
    type:OptionType.SELECT as const,description,
    options:values.map(value=>({label:value==="none"?"Leave unchanged":value==="offline"?"Offline (disconnect Steam chat)":value,value,default:value===initial}))
});
const settings=definePluginSettings({
    online:option("Online","online"),idle:option("Idle","away"),
    invisible:option("Invisible","invisible"),dnd:option("Do Not Disturb","none"),
    hidden:{type:OptionType.BOOLEAN,description:"Use invisible when sharing game activity is turned off",default:false}
});
let last="",hidden:boolean|undefined;
function reset(){last="";hidden=undefined;}
function mirror(value?:{status?:{value?:string};showCurrentGame?:{value?:boolean}}){
    if(!value) return;
    if(typeof value.showCurrentGame?.value==="boolean") hidden=!value.showCurrentGame.value;
    const source=value.status?.value;
    const target=settings.store.hidden && hidden?"invisible":
        source==="online"||source==="dnd"||source==="idle"||source==="invisible"?settings.store[source]:"none";
    if(!values.includes(target)||target==="none"){last="";return;}
    if(target===last) return;
    last=target;
    void VencordNative.native.openExternal("steam://friends/status/"+target).catch(()=>{
        last="";showToast({text:"Open Steam to synchronize status."});
    });
}

export default definePlugin({
    name: "SteamStatusSync",
    description: "Mirror Discord status changes to an installed Steam client using configurable status mappings.",
    tags: ["Activity", "Media"],
    authors: [{ name: "niko", id: 0n }, { name: "HexCord", id: 0n }],
    settings,
    flux:{
        USER_SETTINGS_PROTO_UPDATE(event){mirror(event.settings?.proto?.status);},
        LOGOUT:reset
    },
    stop:reset
});
