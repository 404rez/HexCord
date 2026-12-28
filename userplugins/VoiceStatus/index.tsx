// HexCord adaptation of TestCord · src/testcordplugins/voiceStatus/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { RestAPI, Menu, PermissionStore, PermissionsBits, SelectedChannelStore, ChannelStore, UserStore, showToast } from "@webpack/common";
const settings=definePluginSettings({
    phrases:{type:OptionType.STRING, default:"",description:"Room status queue separated by |"},
    minutes:{type:OptionType.NUMBER,min:10,max:720,default:30,description:"Minutes between changes"}
});
let timer:ReturnType<typeof setTimeout>;
let session=0,active=false;
function stop(){session++;clearTimeout(timer);}
function canSet(id:string){
    const c=ChannelStore.getChannel(id);
    return active && c?.type===2 && SelectedChannelStore.getVoiceChannelId()===id &&
        PermissionStore.can(PermissionsBits.SET_VOICE_CHANNEL_STATUS,c);
}
function apply(id:string,phrases:string[],rotate=false) {
    stop();
    const token=session;
    const owner=UserStore.getCurrentUser()?.id;
    let index=0;
    async function next(){
        if(!owner || token!==session || !canSet(id) || UserStore.getCurrentUser()?.id!==owner) return;
        try {
            await RestAPI.put({url:"/channels/"+id+"/voice-status",body:{status:phrases[index++%phrases.length] || null}});
            if(rotate && token===session) timer=setTimeout(next,Math.max(10,settings.store.minutes || 30)*60000);
        }catch{showToast({text:"Unable to set voice status. Rotation stopped.",variant:"critical"});}
    }
    void next();
}

export default definePlugin({
    name: "VoiceStatus",
    description: "Set, rotate or clear public room status phrases while connected to a voice channel you can manage.",
    authors: [{ name: "dsghwww_41599", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    contextMenus:{"channel-context"(children,{channel}){
        if(!channel || !canSet(channel.id)) return;
        const phrases=settings.store.phrases.split("|").map(t=>t.trim().slice(0,500)).filter(Boolean).slice(0,20);
        children.push(<Menu.MenuItem id="hc-room-status" label="Public room status">
            {phrases.map((s,i)=><Menu.MenuItem key={i} id={"hc-room-status-"+i} label={s} action={()=>apply(channel.id,[s])}/>)}
            {phrases.length>1 && <Menu.MenuItem id="hc-start-status" label="Start rotation" action={()=>apply(channel.id,phrases,true)}/>}
            <Menu.MenuItem id="hc-stop-status" label="Stop rotation" action={stop}/>
            <Menu.MenuItem id="hc-clear-status" label="Clear public status" action={()=>apply(channel.id,[""])}/>
        </Menu.MenuItem>);
    }},
    flux:{LOGOUT:stop,VOICE_CHANNEL_SELECT:stop},
    start(){active=true;},stop(){active=false;stop();}
});
