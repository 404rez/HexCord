// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted for HexCord from nightcord · src/nightcordplugins/qxChat/index.tsx by Nightcord User.
// Copyright (c) 2024–2026 Vendicated and contributors.
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { showToast } from "@webpack/common";
let enabled=false;
const key="hc15-QxChat";
import type { PluginNative } from "@utils/types";
const client=()=>VencordNative.pluginHelpers?.QxChat as PluginNative<typeof import("./native")>|undefined;
function close(){void client()?.close().catch(()=>showToast({text:"Close QxChat manually."}));}
async function open(){
    if(!enabled)return;
    const api=client();
    if(!api)return showToast({text:"Desktop client required."});
    if(!confirm("Open https://qxch.at/app/ in a temporary window? This is a separate service. Never enter Discord credentials. Its local data is discarded on close."))return;
    try{await api.open();}catch{showToast({text:"QxChat unavailable."});}
}
export default definePlugin({
    name: "QxChat",
    description: "Open the external QxChat web app in an isolated temporary desktop window without sharing Discord cookies.",
    authors: [{name:"Nightcord User",id:0n},{name:"HexCord",id:0n}],
    tags: ["Privacy","Chat"],
    start(){enabled=true;},
    stop(){enabled=false;close();},
    flux:{LOGOUT:close},
    toolboxActions:{"QxChat":()=>open()},
    settingsAboutComponent:()=> <Button disabled={!enabled} onClick={()=>open()}>Open QxChat</Button>,

});
