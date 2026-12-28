// SPDX-License-Identifier: GPL-3.0-or-later
import { ChannelStore, DraftStore, DraftType, EmojiStore, GuildMemberStore, GuildRoleStore, GuildStore, PermissionsBits, PermissionStore, MessageStore, RelationshipStore, UserStore, VoiceStateStore, SelectedChannelStore, PresenceStore } from "@webpack/common";
import packages from "./packages.json";

export type Row={value:string;group:string;source:string;time:number};
const created=(id:string)=>/^\d{15,21}$/.test(id)?Number(BigInt(id)>>22n)+1420070400000:0;
const mediaHosts:Record<string,string[]>={github:["github.com"],twitter:["twitter.com","x.com"],tiktok:["tiktok.com"],youtube:["youtube.com","youtu.be"],spotify:["spotify.com"],tenor:["tenor.com"],steam:["steampowered.com","steamcommunity.com"],twitch:["twitch.tv"],music:["spotify.com","music.apple.com","soundcloud.com","bandcamp.com","music.youtube.com","tidal.com"]};
export function collect(topic:string,m:any):Row[]{
    const rows:Row[]=[];
    const add=(v:unknown,g="General",id="",time=0)=>{
        if(v!=null&&String(v).trim()&&rows.length<1000)rows.push({value:String(v).slice(0,6000),group:g,source:id,time});
    };
    const channel=ChannelStore.getChannel(m.channel_id);
    const gid=channel?.guild_id;
    const guild:any=gid&&GuildStore.getGuild(gid);
    const user=(id:string)=>UserStore.getUser(id)?.username||id;
    const allowed=(id:string)=>id&&!RelationshipStore.isBlocked(id);
    const seen=new Set<string>();
    const link=(g:string,c:string,id="")=>"https://discord.com/channels/"+(g||"@me")+"/"+c+(id?"/"+id:"");
    if(topic==="plugin"){
        packages.filter(p=>p.kind!=="Local tool").forEach(p=>add(p.name+" · "+p.path.split("/")[0],p.kind,p.path));
    }else if(topic==="friend"){
        for(const id of RelationshipStore.getFriendIDs())if(allowed(id))add(user(id),PresenceStore.getStatus(id)||"offline",id);
    }else if(["server","icon","banner","mutual"].includes(topic)){
        for(const g of Object.values(GuildStore.getGuilds())){
            if(topic==="mutual"&&!GuildMemberStore.getMember(g.id,m.author.id))continue;
            if(topic==="icon"||topic==="banner"){
                const hash=g[topic];
                if(hash)add("https://cdn.discordapp.com/"+topic+"s/"+g.id+"/"+hash+(hash.startsWith("a_")?".gif":".png")+"?size=1024",g.name,g.id);
            }else add(g.name+" · https://discord.com/channels/"+g.id,g.name.slice(0,1),g.id,created(g.id));
        }
    }else if(["camera","voice","stream","mute","deafen"].includes(topic)){
        const vc=SelectedChannelStore.getVoiceChannelId();
        if(vc)for(const v of Object.values(VoiceStateStore.getVoiceStatesForChannel(vc)??{})){
            if(!allowed(v.userId)||topic==="camera"&&!v.selfVideo||topic==="stream"&&!v.selfStream)continue;
            const state=topic==="mute"?v.selfMute||v.mute?"Muted":"Unmuted":topic==="deafen"?v.selfDeaf||v.deaf?"Deafened":"Hearing":ChannelStore.getChannel(vc)?.name||"Call";
            add(user(v.userId),state,v.userId);
        }
    }else if(guild&&["room","category","draft","channel","folder"].includes(topic)){
        const channels=Object.values(ChannelStore.getMutableGuildChannelsForGuild(gid)??{}).filter(c=>PermissionStore.can(PermissionsBits.VIEW_CHANNEL,c));
        const categories=new Map(channels.map(c=>[c.id,c.name]));
        for(const c of channels){
            const group=categories.get(c.parent_id!)||guild.name;
            if(topic==="room"){
                if([2,13].includes(c.type))add(c.name+" · "+Object.keys(VoiceStateStore.getVoiceStatesForChannel(c.id)??{}).length+" connected",group,c.id);
            }else if(topic==="category"){
                if(c.type===4)add(c.name,guild.name,c.id);
            }else if(topic==="draft")add(DraftStore.getDraft(c.id,DraftType.ChannelMessage),c.name,c.id);
            else if(topic==="folder"){if(c.type!==4)add(c.name,group,c.id);}
            else add(c.name+" · "+link(gid,c.id),group,c.id,created(c.id));
        }
    }else if(guild&&topic==="expression"){
        for(const e of EmojiStore.getGuildEmoji(gid)??[])add("<"+(e.animated?"a":"")+":"+e.name+":"+e.id+">",guild.name,e.id);
    }else if(guild&&["member","joined","role","boost","staff","alias"].includes(topic)){
        const roles=Object.fromEntries(GuildRoleStore.getSortedRoles(gid).map(r=>[r.id,r]));
        if(topic==="role"){
            for(const r of Object.values(roles))add(r.name+" · "+(r.colorString||"default"),r.managed?"Managed":"Server",r.id);
        }else for(const x of GuildMemberStore.getMembers(gid)??[]){
            if(!allowed(x.userId))continue;
            const name=user(x.userId);
            if(topic==="joined"&&x.joinedAt)add(new Date(x.joinedAt).toLocaleDateString(),name,x.userId,+new Date(x.joinedAt));
            if(topic==="staff")for(const r of x.roles)if(/admin|staff|moderator|\bmod\b/i.test(roles[r]?.name||""))add(name,roles[r].name,x.userId);
            if(topic==="member")add(x.nick||name,x.roles.map(id=>roles[id]?.name).filter(Boolean).join(", ")||guild.name,x.userId);
            if(topic==="boost"&&x.premiumSince)add(name,guild.name,x.userId,+new Date(x.premiumSince));
            if(topic==="alias"&&x.nick)add(x.nick,name,x.userId);
        }
    }else{
        const messages:any[]=MessageStore.getMessages(m.channel_id)?._array?.slice(-200)??[];
        if(!messages.some(x=>x.id===m.id))messages.push(m);
        messages.sort((a,b)=>+new Date(a.timestamp)-+new Date(b.timestamp));
        for(const x of messages){
            const a=x.author;
            if(!a||x.blocked||!allowed(a.id)||x.messageSnapshots?.length||x.channel_id!==m.channel_id||rows.length>=1000)continue;
            const s=String(x.content||"").slice(0,6000),name=a.username||a.id,t=+new Date(x.timestamp)||created(x.id),date=new Date(t);
            const jump=link(gid,m.channel_id,x.id);
            const put=(v:unknown,g=name)=>add(v,g,jump,t);
            const each=(re:RegExp)=>{for(const part of s.matchAll(re))put(part[1]??part[0]);};
            if(["author","name","account","avatar","profile","status","activity","game","badge"].includes(topic)){
                if(seen.has(a.id))continue;
                seen.add(a.id);
            }
            switch(topic){
                case "reply":if(x.messageReference?.message_id)put("↪ "+x.messageReference.message_id+" "+s);break;
                case "mention":each(/<[@#][!&]?\d+>/g);break;
                case "ping":if(s.includes("<@"+UserStore.getCurrentUser().id+">")||s.includes("<@!"+UserStore.getCurrentUser().id+">"))put(s);break;
                case "quote":each(/^>\s+(.+)$/gm);break;
                case "emoji":for(const e of s.matchAll(/<(a?):(\w+):(\d+)>/g))put("https://cdn.discordapp.com/emojis/"+e[3]+(e[1]?".gif":".png"),e[2]);break;
                case "sticker":for(const e of x.stickerItems??[])put(e.name+" · "+e.id);break;
                case "reaction":for(const e of x.reactions??[])put(e.count+" × "+e.emoji.name);break;
                case "poll":if(x.poll)put([x.poll.question?.text,...(x.poll.answers||[]).map((p:any)=>p.pollMedia?.text??p.poll_media?.text)].join("\n"));break;
                case "attachment":case "image":case "video":case "audio":case "note":case "file":case "upload":
                    for(const f of x.attachments??[]){
                        const type=f.content_type||f.contentType||"unknown";
                        if(topic==="file")put(f.filename+" · "+f.size+" bytes");
                        else if(topic==="upload")put(f.size+" bytes · "+type,f.filename);
                        else if(topic==="attachment")put(f.url);
                        else if(topic==="note"?f.waveform:type.startsWith(topic+"/"))put(f.url+(f.width?" · "+f.width+"×"+f.height:f.duration_secs?" · "+f.duration_secs+"s":""));
                    }break;
                case "embed":for(const e of x.embeds??[])put([e.rawTitle,e.url].filter(Boolean).join(" "));break;
                case "media":for(const e of x.embeds??[])for(const item of [e.image,e.video,e.thumbnail])put(item?.url);break;
                case "code":each(/\x60{3}([\s\S]+?)\x60{3}/g);break;
                case "markdown":each(/(\*\*.+?\*\*|__.+?__|~~.+?~~|\x60.+?\x60)/g);break;
                case "spoiler":each(/\|\|(.+?)\|\|/g);break;
                case "timestamp":for(const e of s.matchAll(/<t:(\d{1,11})(?::\w)?>/g))put(new Date(+e[1]*1000).toLocaleString());break;
                case "word":each(/\p{L}{4,}/gu);break;
                case "keyword":put(s);break;
                case "long":if(s.length>500)put(s);break;
                case "edited":if(x.editedTimestamp)put(new Date(x.editedTimestamp).toLocaleString()+" · "+s);break;
                case "pin":if(x.pinned)put(s);break;
                case "bot":if(a.bot)put(s);break;
                case "webhook":if(x.webhookId)put(s);break;
                case "tag":each(/#[\p{L}\d_]+/gu);break;
                case "command":each(/^[/!]\S+.*$/gm);break;
                case "thread":if(x.thread)put(link(gid,x.thread.id));break;
                case "message":put(s+" "+jump);break;
                case "chat":put(date.toLocaleString()+" · "+s);break;
                case "author":put("https://discord.com/users/"+a.id);break;
                case "name":put(a.globalName||name);break;
                case "account":put(new Date(created(a.id)).toLocaleDateString());break;
                case "avatar":put(a.getAvatarURL?.(gid,512));break;
                case "profile":put([a.globalName||name,a.id,new Date(created(a.id)).toLocaleDateString()].join(" · "));break;
                case "status":put(PresenceStore.getStatus(a.id)||"offline");break;
                case "activity":case "game":for(const e of PresenceStore.getActivities(a.id)??[])if(topic==="activity"||e.type===0)put(topic==="game"?e.name:[e.name,e.details,e.state].filter(Boolean).join(" · "));break;
                case "badge":if(a.publicFlags)put(a.publicFlags);break;
                case "dm":if(!gid)put(jump);break;
                case "notification":if(a.id!==UserStore.getCurrentUser().id)put(s);break;
                case "time":put(date.toLocaleTimeString());break;
                case "day":put(date.toLocaleDateString());break;
                case "streak":if(!seen.has(a.id+date.toDateString()))put(date.toDateString());seen.add(a.id+date.toDateString());break;
                case "number":each(/\b\d+(?:\.\d+)?\b/g);break;
                case "text":s.split(/\n+/).forEach(v=>put(v));break;
                case "noteText":each(/^(?:[-*] |\[.\]|todo|remind|task).*$/gim);break;
                default:
                    if(!Object.hasOwn(mediaHosts,topic)&&!["gif","domain","link","invite"].includes(topic))break;
                    for(const v of new Set([...(s.match(/https?:\/\/[^\s<>"]+/gi)??[]),...(x.attachments||[]).map((e:any)=>e.url),...(x.embeds||[]).map((e:any)=>e.url)])){
                        let url:URL;
                        try{url=new URL(v);}catch{continue;}
                        if(!/^https?:$/.test(url.protocol)||url.username||url.password)continue;
                        const h=url.hostname;
                        if(topic==="domain")put(h);
                        else if(topic==="link"||topic==="gif"&&(/\.gif$/i.test(url.pathname)||/(^|\.)tenor\.com$/.test(h))||topic==="invite"&&(/^(www\.)?discord\.gg$/.test(h)||h==="discord.com"&&url.pathname.startsWith("/invite/"))||mediaHosts[topic]?.some(d=>h===d||h.endsWith("."+d)))put(url.href);
                    }
            }
        }
    }
    return rows;
}
