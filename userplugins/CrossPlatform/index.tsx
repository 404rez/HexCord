// HexCord adaptation of Esharq · src/esharqplugins/crossPlatform.desktop/index.tsx
/*
 * Esharq, a Discord client mod
 * Copyright (c) 2026 LOSTSTR
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { TextInput, UserStore, RelationshipStore, useState, useEffect, useRef } from "@webpack/common";
import type { PluginNative } from "@utils/types";
type Native=PluginNative<typeof import("./native")>;
const native=()=>VencordNative.pluginHelpers?.CrossPlatform as Native|undefined;
let revision=0;
function cancel(){
    revision++;
    void native()?.cancel().catch(()=>console.warn("[CrossPlatform] Session closed"));
}
function Panel(){
    const [discord,setDiscord]=useState("");
    const [account,setAccount]=useState("");
    const [key,setKey]=useState("");
    const [result,set]=useState("");
    const [busy,working]=useState(false);
    const owner=useRef(UserStore.getCurrentUser()?.id);
    useEffect(()=>cancel,[]);
    async function check(steam:boolean){
        const friend=UserStore.getUser(discord);
        if(!friend||!RelationshipStore.isFriend(discord))return set("Choose a current Discord friend by ID.");
        if(!isPluginEnabled("CrossPlatform")||owner.current!==UserStore.getCurrentUser()?.id)return;
        const token=++revision;
        setKey("");working(true);set("Checking…");
        try{
            const value=await native()?.check(steam,account.trim(),key.trim());
            if(!value)throw Error();
            if(token===revision)set(friend.username+" · "+(steam?"Steam":"Hypixel")+" · "+value);
        }catch{if(token===revision)set("Check your desktop client, service ID and API key.");}
        finally{working(false);}
    }
    return <><p>One lookup per click. Only the platform ID and your service API key go to that service. The key is cleared after the request.</p>
        <TextInput value={discord} onChange={setDiscord} aria-label="Discord friend ID" placeholder="Discord friend ID"/>
        <TextInput value={account} onChange={setAccount} aria-label="Platform ID" placeholder="SteamID64 or Minecraft UUID"/>
        <TextInput value={key} type="password" onChange={setKey} aria-label="Platform API key" placeholder="Platform API key"/>
        <Button disabled={!key||busy} onClick={()=>check(true)}>Check Steam</Button>
        <Button disabled={!key||busy} onClick={()=>check(false)}>Check Hypixel</Button>
        <p role="status">{result}</p></>;
}

export default definePlugin({
    name: "CrossPlatform",
    description: "Check a linked Steam or Hypixel friend's current game privately in Discord with a session API key.",
    tags: ["Activity", "Media"],
    authors: [{ name: "LOSTSTR", id: 0n }, { name: "HexCord", id: 0n }],
    settingsAboutComponent:()=>isPluginEnabled("CrossPlatform")?<Panel/>:<p>Enable on desktop to check a linked friend.</p>,
    stop:cancel,flux:{LOGOUT:cancel}
});
