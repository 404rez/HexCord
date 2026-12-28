// HexCord adaptation of TestCord · src/testcordplugins/PrettyNotifications.desktop/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { ChannelStore, NavigationRouter, StreamerModeStore, UserStore } from "@webpack/common";
const settings=definePluginSettings({
    preview:{type:OptionType.BOOLEAN,default:false,description:"Show Discord's notification title and message text on the desktop"},
    group:{type:OptionType.BOOLEAN,default:true,description:"Replace the previous notification from the same conversation"},
    silent:{type:OptionType.BOOLEAN,default:true,description:"Silence the system notification sound"}
});
const open=new Set<Notification>();
function clear(){for(const note of open) note.close();open.clear();}
function privacy(){if(StreamerModeStore.enabled)clear();}
let active=false;
type Tracking={channel_id?:string;message_id?:string;notif_type?:string};
type Notify=(icon:unknown,title:string,body:string,tracking?:Tracking,options?:{actions?:unknown[]})=>unknown;
const wrappers=new WeakMap<Notify,Notify>();
function wrapNotification(original:Notify){
    if(wrappers.has(original))return wrappers.get(original)!;
    const wrapped:Notify=function(this:unknown,...args){
        const [,title,body,tracking,options]=args;
        try{
            if(active && !StreamerModeStore.enabled && !options?.actions?.length &&
                tracking?.notif_type==="MESSAGE_CREATE" && tracking.channel_id && tracking.message_id &&
                typeof Notification!=="undefined" && Notification.permission==="granted"){
                const channel=ChannelStore.getChannel(tracking.channel_id);
                const owner=UserStore.getCurrentUser()?.id;
                if(channel&&owner){
                    const path="/channels/"+(channel.guild_id||"@me")+"/"+channel.id+"/"+tracking.message_id;
                    const note=new Notification(settings.store.preview?title:"HexCord · New message",{
                        body:settings.store.preview?body:"Click to open the conversation",
                        tag:settings.store.group?"hc-message-"+channel.id:undefined,silent:settings.store.silent
                    });
                    open.add(note);
                    if(open.size>10){const first=open.values().next().value!;first.close();open.delete(first);}
                    note.onclose=()=>open.delete(note);
                    note.onclick=()=>{
                        if(active && open.has(note) && owner===UserStore.getCurrentUser()?.id && ChannelStore.getChannel(channel.id)){
                            window.focus();NavigationRouter.transitionTo(path);
                        }
                        note.close();
                    };
                    note.onerror=()=>{if(open.delete(note)&&active&&!StreamerModeStore.enabled)original.apply(this,args);};
                    return;
                }
            }
        }catch(error){console.warn("[PrettyNotifications] Falling back to Discord",error);}
        return original.apply(this,args);
    };
    wrappers.set(original,wrapped);
    return wrapped;
}

export default definePlugin({
    name: "PrettyNotifications",
    description: "Customize desktop message alerts with private previews, grouped channels and click-to-open navigation.",
    authors: [{ name: "Evi", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Notifications"],
    settings,wrapNotification,
    patches:[{find:"playNotificationSound:",replacement:{match:/(?<=showNotification:\(\)=>)(\i)/,replace:"$self.wrapNotification($1)"}}],
    start(){StreamerModeStore.addChangeListener(privacy);active=true;},
    stop(){active=false;StreamerModeStore.removeChangeListener(privacy);clear();},
    flux:{LOGOUT:clear}
});
