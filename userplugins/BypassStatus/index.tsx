// HexCord adaptation of OpenCord · src/equicordplugins/bypassStatus/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { showNotification } from "@api/Notifications";
import { ChannelStore, Menu, NavigationRouter, PresenceStore, RelationshipStore, SelectedChannelStore, StreamerModeStore, UserGuildSettingsStore, UserStore, showToast } from "@webpack/common";
const settings = definePluginSettings({
    users: { type:OptionType.STRING, default:"", description:"DM sender IDs, separated by commas" },
    channels: { type:OptionType.STRING, default:"", description:"Channel IDs for direct mentions" },
    guilds: { type:OptionType.STRING, default:"", description:"Server IDs for direct mentions" },
    outside: { type:OptionType.BOOLEAN, default:false, description:"Also allow mentions by listed users in servers" },
    preview: { type:OptionType.BOOLEAN, default:false, description:"Include a short message preview" }
});
type List = "users" | "channels" | "guilds";
function ids(key:List) {
    return new Set(settings.store[key].split(/[\s,]+/).filter(Boolean));
}
function choice(key:List,id:string) {
    const checked=ids(key).has(id);
    return <Menu.MenuCheckboxItem id={"hc-dnd-"+key} label="Notify during Do Not Disturb" checked={checked} action={()=>{
        const values=ids(key);
        if(checked) values.delete(id); else values.add(id);
        settings.store[key]=[...values].join(", ");
    }}/>;
}
let active=false;
const seen=new Set<string>();

export default definePlugin({
    name: "BypassStatus",
    description: "Allow specific DMs or direct mentions through Do Not Disturb. Muted conversations and silent messages stay quiet.",
    authors: [{ name: "Inbestigator", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    start(){active=true;},
    stop(){active=false;seen.clear();},
    contextMenus:{
        "user-context"(children,{user}) { if(user) children.push(choice("users",user.id)); },
        "channel-context"(children,{channel}) { if(channel) children.push(choice("channels",channel.id)); },
        "guild-context"(children,{guild}) { if(guild) children.push(choice("guilds",guild.id)); }
    },
    flux:{
        LOGOUT(){seen.clear();},
        MESSAGE_CREATE({message:m}) {
            const me=UserStore.getCurrentUser()?.id;
            if(!me || !m?.author || !m.id || m.state || m.author.id===me || m.flags&4096 || seen.has(m.id) ||
                StreamerModeStore.enabled || RelationshipStore.isBlockedOrIgnored(m.author.id) ||
                PresenceStore.getStatus(me)!=="dnd" || (document.hasFocus() && SelectedChannelStore.getChannelId()===m.channel_id)) return;
            const channel=ChannelStore.getChannel(m.channel_id);
            if(!channel || UserGuildSettingsStore.isGuildOrCategoryOrChannelMuted(channel.guild_id ?? null,channel.id)) return;
            const listed=ids("users").has(m.author.id);
            const direct=m.mentions?.some((u:string|{id:string})=>(typeof u==="string"?u:u.id)===me);
            const allowed=channel.guild_id ? direct && (ids("channels").has(channel.id) || ids("guilds").has(channel.guild_id) ||
                (listed && settings.store.outside)) : listed || ids("channels").has(channel.id);
            if(!allowed) return;
            seen.add(m.id);
            if(seen.size>256) seen.delete(seen.values().next().value!);
            const path="/channels/"+(channel.guild_id || "@me")+"/"+channel.id+"/"+m.id;
            void showNotification({title:"Priority message",body:settings.store.preview ? m.content?.slice(0,120) || "Attachment" : "Click to view in Discord",
                noPersist:true,onClick:()=>{if(active && me===UserStore.getCurrentUser()?.id) NavigationRouter.transitionTo(path);}
            }).catch(()=>showToast({text:"Could not show priority notification."}));
        }
    }
});
