// HexCord adaptation of TestCord · src/testcordplugins/FloeP2PService.desktop/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import type { PluginNative } from "@utils/types";
import { useState, useEffect, showToast } from "@webpack/common";
const api=()=>VencordNative.pluginHelpers?.FloeP2PService as PluginNative<typeof import("./native")>|undefined;
function cancel(){void api()?.cancel().catch(()=>showToast({text:"Floe cancellation failed."}));}
function Panel(){
    const [status,set]=useState("Select a file or folder. Keep the transfer code private.");
    const [pending,busy]=useState(false);
    useEffect(()=>{
        let live=true;
        const timer=setInterval(()=>{if(!pending)void api()?.status().then(s=>{if(live&&s)set(s);}).catch(()=>{if(live)set("Desktop helper unavailable.");});},1500);
        return ()=>{live=false;clearInterval(timer);};
    },[pending]);
    async function send(folder:boolean){
        try{
            const client=api();
            if(!client)return set("Desktop Discord required.");
            busy(true);
            set(await client.send(folder));
        }catch{set("Unable to start. Check the installed Floe executable and active session.");}
        finally{busy(false);}
    }
    return <><p>Anyone with the code may receive your selection. Folders share all contents. Transfers continue after you close settings.</p>
        <Button disabled={pending} onClick={()=>send(false)}>Choose file</Button>
        <Button disabled={pending} onClick={()=>send(true)}>Choose folder</Button>
        <Button onClick={()=>{cancel();set("Cancelled");}}>Cancel transfer</Button>
        <p style={{userSelect:"text",overflowWrap:"anywhere"}} role="status">{status}</p></>;
}

export default definePlugin({
    name: "FloeP2PService",
    description: "Share a file or folder through an installed Floe CLI. Review your selection locally and cancel active transfers.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    stop:cancel,flux:{LOGOUT:cancel},
    settingsAboutComponent: () => isPluginEnabled("FloeP2PService") ? <Panel/> : <p>Enable FloeP2PService to use these controls.</p>
});
