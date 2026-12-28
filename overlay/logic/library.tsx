// SPDX-License-Identifier: GPL-3.0-or-later
import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, sendBotMessage, VencordCommand } from "@api/Commands";
import { addServerListElement, removeServerListElement, ServerListRenderPosition } from "@api/ServerList";
import { SearchIcon } from "@components/Icons";
import { copyWithToast, openUserProfile } from "@utils/discord";
import { ChannelStore, DraftStore, DraftType, EmojiStore, FluxDispatcher, GuildMemberStore, GuildStore, PermissionsBits, PermissionStore, MessageStore, RelationshipStore, UserStore, VoiceStateStore } from "@webpack/common";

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
        options:forUser?[{type:ApplicationCommandOptionType.USER,name:"user",description:"Choose a user",required:name==="mutuals"}]:
            name==="inrole"?[{type:ApplicationCommandOptionType.ROLE,name:"role",description:"Choose a role",required:true}]:
            ["voicefind","sharedmembers","findreply"].includes(name)?[{type:ApplicationCommandOptionType.STRING,name:"query",description:name==="voicefind"?"Channel name":name==="sharedmembers"?"Other server ID":"Message ID",required:true}]:[],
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
            const query=String(findOption(args,"query","")).trim().toLowerCase();
            if(name==="versions"){
                show("HexCord 1.7 \u00b7 Host "+VERSION+" \u00b7 "+(IS_WEB?"Web":"Desktop"));
                return;
            }
            if(name==="mystats" || name==="findreply" || name==="gallery"){
                const cached=MessageStore.getMessages(ctx.channel.id)?._array??[];
                if(name==="mystats"){
                    const me=UserStore.getCurrentUser().id;
                    const mine=cached.filter(m=>m.author?.id===me);
                    const today=new Date().toDateString();
                    const recent=mine.filter(m=>new Date(m.timestamp).toDateString()===today);
                    show("Your messages in this channel cache \u00b7 "+mine.length+" total \u00b7 "+recent.length+" today");
                    return;
                }
                const link=(id:string)=>"https://discord.com/channels/"+(guild||"@me")+"/"+ctx.channel.id+"/"+id;
                const visible=cached.filter(m=>m.author&&!RelationshipStore.isBlocked(m.author.id));
                if(name==="findreply"){
                    if(!/^\d{17,20}$/.test(query)){show("Enter a message ID.");return;}
                    const first=visible.filter(m=>m.messageReference?.message_id===query && m.messageReference.channel_id===ctx.channel.id && !m.messageSnapshots?.length)
                        .sort((a,b)=>a.id.length-b.id.length || a.id.localeCompare(b.id))[0];
                    show(first?link(first.id):"No reply found in this channel cache.");
                    return;
                }
                const images=visible.filter(m=>m.attachments?.some(a=>/\.(png|jpe?g|gif|webp|avif)$/i.test(a.filename)));
                show(list(images.slice(-20).reverse().map(m=>link(m.id)),"No cached image attachments."));
                return;
            }
            if(name==="voicefind"){
                if(!query){show("Enter part of a voice channel name.");return;}
                const rows=Object.values(GuildStore.getGuilds()).flatMap(g=>
                    Object.values(ChannelStore.getMutableGuildChannelsForGuild(g.id)??{})
                        .filter(c=>(c.type===2 || c.type===13) && c.name?.toLowerCase().includes(query) && PermissionStore.can(PermissionsBits.VIEW_CHANNEL,c))
                        .map(c=>safeName(g.name)+" \u00b7 "+safeName(c.name)+" <#"+c.id+">"));
                show(list(rows,"No matching visible voice channels."));
                return;
            }
            if(!guild){show("Use this command in a server.");return;}
            if(name==="boosts" || name==="inrole" || name==="sharedmembers"){
                const members=GuildMemberStore.getMembers(guild)??[];
                if(name==="boosts"){
                    const count=GuildStore.getGuild(guild)?.premiumSubscriberCount;
                    show("Server boosts \u00b7 "+(count??"unknown")+" \u00b7 Cached boosters \u00b7 "+members.filter(m=>m.premiumSince).length);
                    return;
                }
                if(name==="sharedmembers"){
                    if(query===guild || !Object.hasOwn(GuildStore.getGuilds(),query)){show("Enter the ID of another server you belong to.");return;}
                    const other=new Set((GuildMemberStore.getMembers(query)??[]).map(m=>m.userId));
                    show("Members cached in both servers \u00b7 "+members.filter(m=>other.has(m.userId)).length);
                    return;
                }
                const role=findOption(args,"role","");
                const names=members.filter(m=>m.roles.includes(role)).map(m=>safeName(m.nick||UserStore.getUser(m.userId)?.username||"Unknown")).sort();
                show(list(names,"No cached members found for that role."));
                return;
            }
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
