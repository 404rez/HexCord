// HexCord adaptation of Kittycord · src/kittycordplugins/usesKittycord/index.tsx
/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { showToast, useState } from "@webpack/common";
let active=false;
let request:AbortController|undefined;
const host="https://kittycord-analytics.hell-bullet-hb.workers.dev";
async function read(path:string,name:string){
    if(!active)return;
    if(!IS_WEB&&!await VencordNative.csp.isDomainAllowed(host,["connect-src"])){
        if(!active)return;
        const result=await VencordNative.csp.requestAddOverride(host,["connect-src"],name);
        showToast({text:result==="ok"?"Restart Discord to apply permission.":"Domain permission not granted."});
        return;
    }
    if(!active)return;
    request?.abort();
    const job=request=new AbortController();
    const res=await fetch(host+path,{credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",
        signal:AbortSignal.any([job.signal,AbortSignal.timeout(12000)])});
    if(!res.ok)throw Error();
    const data=await res.json();
    if(!job.signal.aborted)return data;
}
import { addProfileBadge, removeProfileBadge, ProfileBadge } from "@api/Badges";
let users=new Set<string>();
const badge:ProfileBadge={id:"hc-uses-kittycord",description:"Listed by Kittycord",
    component:()=> <span title="Listed by Kittycord" aria-label="Listed by Kittycord">🐱</span>,
    shouldShow:({userId})=>users.has(userId)};
function Panel(){
    const [status,report]=useState("");
    async function refresh(){
        try{
            const data=await read("/kc/users","UsesKittycord");
            if(!data)return;
            users=new Set(data.users.filter((id:unknown)=>typeof id==="string"&&/^\d{15,22}$/.test(id)));
            report("Loaded "+users.size+" profiles until logout. Reopen profiles to refresh.");
        }catch{report("Kittycord user directory unavailable.");}
    }
    return <><p>Load the public directory for this session. No profile requests or account announcements.</p>
        <Button onClick={refresh}>Load directory</Button><p role="status">{status}</p></>;
}
function clear(){request?.abort();users.clear();}

export default definePlugin({
    name: "UsesKittycord",
    description: "Show a profile label for accounts in Kittycord's public user directory, loaded manually without registering your account.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    dependencies:["BadgeAPI"],start(){active=true;addProfileBadge(badge);},
    stop(){active=false;clear();removeProfileBadge(badge);},flux:{LOGOUT:clear},
    settingsAboutComponent: () => isPluginEnabled("UsesKittycord") ? <Panel/> : <p>Enable UsesKittycord to use these controls.</p>
});
