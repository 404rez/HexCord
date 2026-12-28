// HexCord adaptation of OpenCord · src/testcordplugins/lastfmRichPresence/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { FluxDispatcher, TextInput, UserStore, useState } from "@webpack/common";
const settings=definePluginSettings({
    username:{type:OptionType.STRING, default:"", description:"Last.fm username"},
    application:{type:OptionType.STRING, default:"", description:"Discord application ID"},
    listening:{type:OptionType.BOOLEAN, default:true, description:"Use listening instead of playing"}
});
let key="", owner="", active=false;
let job:AbortController | undefined;
let timer: ReturnType<typeof setTimeout>;
function publish(activity:object | null) {
    FluxDispatcher.dispatch({ type:"LOCAL_ACTIVITY_UPDATE", socketId:"hc-lastfm", activity });
}
function clear() {
    clearTimeout(timer);
    job?.abort();
    key=owner="";
    FluxDispatcher.wait(()=>{ if(!key) publish(null); });
}
async function refresh() {
    const { username,application,listening } = settings.store;
    if (!active || !key || !owner || owner!==UserStore.getCurrentUser()?.id) return clear();
    const next=job=new AbortController();
    try {
        const query = new URLSearchParams({method:"user.getRecentTracks",user:username.trim(),api_key:key,format:"json",limit:"1"});
        const res=await fetch("https://ws.audioscrobbler.com/2.0/?"+query, {signal:next.signal, credentials:"omit",redirect:"error",referrerPolicy:"no-referrer"});
        const track=(await res.json()).recenttracks?.track?.[0];
        if (next.signal.aborted) return;
        publish(track?.["@attr"]?.nowplaying==="true" ? { application_id:application, type:listening?2:0,
            name:"Last.fm", details:String(track.name).slice(0,128), state:String(track.artist?.["#text"] || "").slice(0,128), flags:1 } : null);
    } catch { if(!next.signal.aborted) publish(null); }
    if(!next.signal.aborted) timer=setTimeout(refresh,45000);
}
function Panel() {
    const [value,set]=useState("");
    const { username,application }=settings.use(["username","application"]);
    return <><TextInput type="password" aria-label="Last.fm API key" placeholder="Session API key" value={value} onChange={set}/>
        <Button disabled={!active || !username.trim() || !/^\d{16,22}$/.test(application) || !value.trim()}
            onClick={()=>{ clear(); key=value.trim(); owner=UserStore.getCurrentUser()?.id ?? ""; set(""); void refresh(); }}>Share playback</Button>
        <Button onClick={clear}>Disconnect</Button></>;
}

export default definePlugin({
    name: "LastFMRichPresence",
    description: "Publish the currently scrobbling Last.fm track using your own API key for this session.",
    authors: [{ name: "Sharp", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media"],
    settings,settingsAboutComponent:()=>isPluginEnabled("LastFMRichPresence") ? <Panel/> : <p>Enable the plugin to use these controls.</p>,
    start(){ active=true; }, stop(){ active=false; clear(); }, flux:{ LOGOUT:clear }
});
