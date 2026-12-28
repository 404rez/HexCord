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
const settings = definePluginSettings({
    engine:{type:OptionType.SELECT,description:"Search provider",options:[
        {label:"Qwant",value:"qwant",default:true},{label:"DuckDuckGo",value:"duckduckgo"}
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
    toolboxActions:{"Temporary search":()=>search("")},
    stop(){void browser()?.close().catch(()=>showToast({text:"Close the temporary search window manually."}));},
    settingsAboutComponent: () => isPluginEnabled("PrivateSearchBrowser") ? <Panel/> : <p>Enable PrivateSearchBrowser to use these controls.</p>
});
