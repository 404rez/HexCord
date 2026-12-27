// SPDX-License-Identifier: GPL-3.0-or-later
import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, sendBotMessage, VencordCommand } from "@api/Commands";
import { addServerListElement, removeServerListElement, ServerListRenderPosition } from "@api/ServerList";
import { SearchIcon } from "@components/Icons";
import { copyWithToast, openUserProfile } from "@utils/discord";
import { ChannelStore, DraftStore, DraftType, EmojiStore, FluxDispatcher, GuildMemberStore, GuildStore, PermissionsBits, PermissionStore, UserStore, VoiceStateStore } from "@webpack/common";

// Adapted from Equicord's ServerSearch. Copyright 2023 Vendicated, camila314 and contributors.
function SearchButton() {
    return <button type="button" className="hc-search-server" aria-label="Search servers" title="Search servers"
        onClick={()=>FluxDispatcher.dispatch({type:"QUICKSWITCHER_SHOW",query:"*",queryMode:null})}>
        <SearchIcon width={20} height={20}/>
    </button>;
}
export const mountSearch = () => addServerListElement(ServerListRenderPosition.Above,SearchButton);
export const unmountSearch = () => removeServerListElement(ServerListRenderPosition.Above,SearchButton);

const safeName = (s:string) => s.replace(/[\x60@<>*_~|\r\n]/g," ").slice(0,100);
function list(items:string[],missing:string) {
    if(!items.length)return missing;
    let out="";
    for(const [i,item] of items.entries()){
        if(out.length+item.length>1840)return out+"… "+(items.length-i)+" more";
        out+=item+"\n";
    }
    return out;
}

// Commands stay local. The caller chooses when to export emoji metadata.
export function makeTool(name:string, description:string):VencordCommand {
    const forUser = name==="profile" || name==="mutuals";
    return {
        name, description, inputType:ApplicationCommandInputType.BUILT_IN,
        options:forUser?[{type:ApplicationCommandOptionType.USER,name:"user",description:"Choose a user",required:name==="mutuals"}]:[],
        async execute(args,ctx) {
            const show=(content:string)=>{sendBotMessage(ctx.channel.id,{content:"HexCord · Only you\n"+content});};
            const guild=ctx.channel.guild_id;
            if(forUser){
                const id=findOption(args,"user",UserStore.getCurrentUser().id);
                if(name==="profile"){
                    try { await openUserProfile(id); } catch { show("Unable to open that profile."); }
                    return;
                }
                const shared=Object.values(GuildStore.getGuilds()).filter(g=>GuildMemberStore.getMember(g.id,id));
                show(list(shared.map(g=>safeName(g.name)).sort(),"No mutual servers found in the local cache."));
                return;
            }
            if(!guild){show("Use this command in a server.");return;}
            if(name==="icons"){
                const icons=EmojiStore.getGuildEmoji(guild)??[];
                if(!icons.length){show("No emoji available.");return;}
                const rows=icons.map(e=>({name:e.name,id:e.id,animated:!!e.animated}));
                try {await copyWithToast(JSON.stringify(rows,null,2),"Copied emoji list");}
                catch {show("Cannot write to the clipboard.");}
                return;
            }
            const channels=Object.values(ChannelStore.getMutableGuildChannelsForGuild(guild)??{})
                .filter(c=>PermissionStore.can(PermissionsBits.VIEW_CHANNEL,c));
            if(name==="drafts"){
                const drafts=channels.filter(c=>DraftStore.getDraft(c.id,DraftType.ChannelMessage)?.trim());
                show(list(drafts.map(c=>"#"+safeName(c.name)),"No drafts in visible server channels."));
                return;
            }
            if(name==="voicecount"){
                const calls=channels.filter(c=>c.type===2 || c.type===13)
                    .map(c=>({name:c.name,count:Object.keys(VoiceStateStore.getVoiceStatesForChannel(c.id)??{}).length}))
                    .sort((a,b)=>b.count-a.count);
                show(list(calls.map(c=>c.count+" · "+safeName(c.name)),"No visible voice channels."));
            }
        }
    };
}
