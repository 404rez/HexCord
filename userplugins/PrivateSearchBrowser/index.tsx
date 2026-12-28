// HexCord adaptation of TestCord · src/testcordplugins/PrivateSearchBrowser.desktop/index.tsx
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
import { TextInput, showToast, useState } from "@webpack/common";
import { addServerListElement, removeServerListElement, ServerListRenderPosition } from "@api/ServerList";
function shortcut(){
    return <button aria-label="Open temporary search" title="Temporary search" style={{width:40,height:40,margin:"4px auto",display:"block",color:"var(--interactive-normal)",background:"var(--background-surface-high)",borderRadius:12,cursor:"pointer"}} onClick={()=>search("")}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
    </button>;
}
const settings = definePluginSettings({
    shortcut:{type:OptionType.BOOLEAN,default:false,restartNeeded:true,description:"Show temporary search above the server list"},
    engine:{type:OptionType.SELECT,description:"Search provider",options:[
        {label:"Qwant",value:"qwant",default:true},{label:"DuckDuckGo",value:"duckduckgo"},
        {label:"Brave Search",value:"brave"},{label:"Google",value:"google"},{label:"Bing",value:"bing"}
    ]}
});
const browser=()=>VencordNative.pluginHelpers?.PrivateSearchBrowser as PluginNative<typeof import("./native")> | undefined;
async function search(query:string){
    try{
        const api=browser();
        if(!api || !isPluginEnabled("PrivateSearchBrowser")) throw Error();
        await api.search(settings.store.engine,query);
    }catch{showToast({text:"Temporary search unavailable. Requires desktop Discord.",variant:"critical"});}
}
function Panel(){
    const [query,set]=useState("");
    return <><p>The provider receives the query and your IP address. Downloads and popup windows are disabled.</p>
        <TextInput value={query} onChange={set} placeholder="Search privately" aria-label="Private search"/>
        <Button onClick={()=>search(query)}>Open search window</Button></>;
}

export default definePlugin({
    name: "PrivateSearchBrowser",
    description: "Search in a temporary desktop window without sharing Discord cookies. Close it to discard its session.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy"],
    settings,
    dependencies:["ServerListAPI"],
    start(){if(settings.store.shortcut)addServerListElement(ServerListRenderPosition.Above,shortcut);},
    toolboxActions:{"Temporary search":()=>search("")},
    stop(){removeServerListElement(ServerListRenderPosition.Above,shortcut);void browser()?.close().catch(()=>showToast({text:"Close the temporary search window manually."}));},
    settingsAboutComponent: () => isPluginEnabled("PrivateSearchBrowser") ? <Panel/> : <p>Enable PrivateSearchBrowser to use these controls.</p>
});
