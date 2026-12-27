// SPDX-License-Identifier: GPL-3.0-or-later
import { NavContextMenuPatchCallback } from "@api/ContextMenu";
import { copyWithToast } from "@utils/discord";
import type { Message, User } from "@vencord/discord-types";
import { Menu, PresenceStore, showToast, UserProfileStore } from "@webpack/common";

interface Target { message?: Message; user?: User; }

function getText(name:string,{message,user}:Target) {
    if(name==="CopyMediaLink"){
        const urls = (message?.attachments ?? []).map(a=>a.url).filter(url=>/^https:\/\/(?:cdn\.discordapp\.com|media\.discordapp\.net)\/attachments\/[^\s]+$/.test(url));
        return [...new Set(urls)].join("\n");
    }
    if(name==="CopyStickerLinks"){
        const links = (message?.stickerItems ?? []).flatMap(({id,format_type})=>{
            if(!/^\d{16,20}$/.test(id))return [];
            const ext = ({1:"png",2:"png",3:"json",4:"gif"} as Record<number,string>)[format_type];
            return ext ? ["https://cdn.discordapp.com/stickers/"+id+"."+ext] : [];
        });
        return [...new Set(links)].join("\n");
    }
    if(!user || !/^\d{16,20}$/.test(user.id)) return;
    if(name==="CopyStatusUrls"){
        const status=PresenceStore.getActivities(user.id)?.find(a=>a.type===4)?.state;
        const links=status?.match(/https?:\/\/[^\s<>]+/gi) ?? [];
        return [...new Set(links.filter(s=>{try {return !!new URL(s).hostname;} catch {return false;}}))].join("\n");
    }
    if(name==="CopyUserMention")return "<@"+user.id+">";
    if(name==="CopyProfileColors"){
        const colors=UserProfileStore.getUserProfile(user.id)?.themeColors;
        if(!colors?.length || colors.some(n=>!Number.isInteger(n)||n<0||n>0xffffff))return;
        return colors.map(n=>"#"+n.toString(16).padStart(6,"0")).join(" ");
    }
    if(name==="AvatarGrabber"){
        const url=user.getAvatarURL?.(undefined,1024,true);
        if(/^https:\/\/cdn\.discordapp\.com\/(?:embed\/)?avatars\/[a-zA-Z0-9_/.?=&-]+$/.test(url))return url;
    }
}

export function copyMenu(name:string,label:string):NavContextMenuPatchCallback {
    return (children,target:Target) => {
        const value=getText(name,target);
        if(!value)return;
        children.push(<Menu.MenuItem id={"pd-"+name.toLowerCase()} label={label}
            action={async () => {
                try {
                    await copyWithToast(value, "Copied to clipboard");
                } catch {
                    showToast({ text: "Clipboard unavailable. Check your permissions.", variant: "critical" });
                }
            }} />);
    };
}
