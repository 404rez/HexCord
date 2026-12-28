// HexCord adaptation of Illegalcord · src/illegalcordplugins/AntiUser/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { findByPropsLazy } from "@webpack";
import { ChannelStore, SelectedChannelStore, UserStore, Menu, PermissionStore, PermissionsBits, VoiceStateStore, FluxDispatcher, showToast } from "@webpack/common";
const actions=findByPropsLazy("selectVoiceChannel","selectChannel");
const settings=definePluginSettings({
    fallback:{type:OptionType.STRING, default:"",description:"Destination voice channel ID in the same server"},
    users:{type:OptionType.STRING, default:"",description:"Avoid these user IDs separated by commas"}
});
let active=false;
const ids=()=>new Set(settings.store.users.split(/[\s,]+/).filter(Boolean));
function move(from:string) {
    if(!active || SelectedChannelStore.getVoiceChannelId()!==from) return;
    const blocked=ids();
    if(!Object.values(VoiceStateStore.getVoiceStatesForChannel(from) ?? {}).some(s=>blocked.has(s.userId))) return;
    const dest=ChannelStore.getChannel(settings.store.fallback.trim());
    const source=ChannelStore.getChannel(from);
    if(!source?.guild_id || !dest || dest.isNSFW() || dest.id===from || dest.type!==2 || source.guild_id!==dest.guild_id ||
        !PermissionStore.can(PermissionsBits.VIEW_CHANNEL,dest) || !PermissionStore.can(PermissionsBits.CONNECT,dest))
        return showToast({text:"Choose an accessible fallback voice channel in this server."});
    const members=Object.values(VoiceStateStore.getVoiceStatesForChannel(dest.id) ?? {});
    const avoided=ids();
    if((dest.userLimit && dest.userLimit<=members.length) || members.some(m=>avoided.has(m.userId)))
        return showToast({text:"Fallback room unavailable."});
    actions.selectVoiceChannel(dest.id);
}

export default definePlugin({
    name: "AntiUser",
    description: "Switch to a chosen fallback voice room when a listed user joins your call. No automatic disconnects.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    start(){active=true;}, stop(){active=false;},
    contextMenus: { "user-context"(children,{user}){
        if(!user || user.id===UserStore.getCurrentUser()?.id) return;
        const listed=ids().has(user.id);
        children.push(<Menu.MenuItem id="hc-avoid" label={listed?"Remove voice avoidance":"Avoid in voice"} action={()=>{
            const next=ids();if(listed) next.delete(user.id);else next.add(user.id);
            settings.store.users=[...next].join(",");
        }}/>);
    } },
    flux:{ VOICE_STATE_UPDATES({voiceStates}){
        const from=SelectedChannelStore.getVoiceChannelId();
        if(!from || !settings.store.fallback) return;
        const avoided=ids();
        if(voiceStates.some((s:{channelId:string;oldChannelId:string;userId:string})=>s.channelId===from && s.oldChannelId!==from &&
            s.userId!==UserStore.getCurrentUser()?.id && avoided.has(s.userId))) FluxDispatcher.wait(()=>move(from));
    } }
});
