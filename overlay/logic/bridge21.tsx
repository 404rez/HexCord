// SPDX-License-Identifier: GPL-3.0-or-later
// All executable operations are local. Templates come from the build, never from downloaded scripts.
import { copyWithToast, insertTextIntoChatInputBox } from "@utils/discord";
import { saveFile } from "@utils/web";
import { RelationshipStore, PresenceStore, VoiceStateStore, RTCConnectionStore, ChannelStore, GuildStore, GuildMemberStore, UserStore, Menu, React, SelectedChannelStore, showToast } from "@webpack/common";
import { registerMessageTool, previewText } from "./messageTools";
import recipes from "./recipes21.json";

export type Recipe = { op:string; value:string; label:string };
const recipesByName:Record<string,Recipe>=recipes;
const alphabet="abcdefghijklmnopqrstuvwxyz";
const urls=/https?:\/\/[^\s<>"`]+/gi;
const label=(x:any)=>String(x??"");
const snow=(id:string)=>/^\d{15,21}$/.test(id)?new Date(Number(BigInt(id)>>22n)+1420070400000):null;
const date=(d:Date|null)=>d&&Number.isFinite(+d)?d.toLocaleString():"";
const day=86400000;
const unique=(items:string[])=>[...new Set(items)].join("\n");
const lines=(s:string)=>s.split(/\r?\n/);
const safeUrl=(s:string)=>{
    try{
        const u=new URL(s);
        return /^(http|https):$/.test(u.protocol)&&!u.username&&!u.password?u:null;
    }catch{return null;}
};
const tags=(s:string)=>Array.from(s.matchAll(/<(a?):(\w+):(\d+)>/g));
const words=(s:string)=>s.trim().split(/\s+/u).filter(Boolean);
const transforms:Record<string,(s:string)=>string>={
    clap:s=>words(s).join(" 👏 "),
    clapcaps:s=>words(s.toUpperCase()).join("👏"),
    regional:s=>s.toLowerCase().replace(/[a-z]/g,c=>String.fromCodePoint(0x1f1e6+alphabet.indexOf(c))+" "),
    fenced:s=>"```\n"+s.replaceAll("```","` ` `")+"\n```",
    ansi:s=>"```ansi\n\x1b[1;36m"+s.replaceAll("`","’")+"\x1b[0m\n```",
    split:s=>[...s.matchAll(/[\s\S]{1,1900}/gu)].map((m,i)=>"Part "+(i+1)+"\n"+m[0]).join("\n\n"),
    dl:s=>tags(s).map(t=>"https://cdn.discordapp.com/emojis/"+t[3]+(t[1]?".gif":".png")).join("\n"),
    youtube:s=>(s.match(urls)??[]).filter(raw=>/^(www\.)?(youtube\.com|youtu\.be)$/.test(safeUrl(raw)?.hostname??"")).join("\n"),
    uwu:s=>s.replace(/[rl]/g,"w").replace(/[RL]/g,"W").replace(/n([aeiou])/gi,"ny$1")+" uwu",
    owo:s=>s.replace(/ove/gi,"uv").replace(/!+/g," owo!")+" OwO",
    mock:s=>[...s].map((c,i)=>i%2?c.toUpperCase():c.toLowerCase()).join(""),
    sarcasm:s=>s.replace(/\s*$/," /s"),
    zalgo:s=>s.normalize("NFD").replace(/\p{M}{2,}/gu,"").normalize("NFC"),
    full:s=>s.replace(/[!-~]/g,c=>String.fromCodePoint(c.charCodeAt(0)+0xfee0)).replaceAll(" ","　"),
    small:s=>s.toLowerCase().replace(/[a-z]/g,c=>"ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘqʀꜱᴛᴜᴠᴡxʏᴢ"[alphabet.indexOf(c)]),
    spaced:s=>[...s].join(" "),vertical:s=>[...s].join("\n"),
    bubble:s=>s.toLowerCase().replace(/[a-z]/g,c=>String.fromCodePoint(0x24d0+alphabet.indexOf(c))),
    italic:s=>s.replace(/[A-Za-z]/g,c=>String.fromCodePoint((c<"a"?0x1d63c:0x1d656)+alphabet.indexOf(c.toLowerCase()))),
    clean:s=>s.replace(urls,raw=>{
        const u=safeUrl(raw);
        if(!u)return raw;
        for(const k of [...u.searchParams.keys()])if(/^(utm_|fbclid|gclid|igshid|mc_)/i.test(k))u.searchParams.delete(k);
        return u.href;
    }),
    strip:s=>s.replace(urls,raw=>raw.split(/[?#]/)[0]),
    canary:s=>s.replace(/https:\/\/(?:ptb\.)?discord\.com\/channels\//gi,"https://canary.discord.com/channels/"),
    stable:s=>s.replace(/https:\/\/(?:ptb|canary)\.discord\.com\/channels\//gi,"https://discord.com/channels/"),
    x:s=>s.replace(/https:\/\/(?:www\.)?(?:twitter|x)\.com\//ig,"https://vxtwitter.com/"),
    ig:s=>s.replace(/https:\/\/(?:www\.)?instagram\.com\//ig,"https://instagramez.com/"),
    tt:s=>s.replace(/https:\/\/(?:www\.)?tiktok\.com\//ig,"https://tnktok.com/"),
    silent:s=>"@silent "+s,spoiler:s=>"||"+s.replaceAll("||","")+"||",
    numbered:s=>lines(s).map((l,i)=>i+1+". "+l).join("\n"),
    quote:s=>lines(s).map(l=>"> "+l).join("\n"),
    code:s=>s.match(/```[^\n]*\n([\s\S]*?)```/)?.[1]??s.match(/`([^`]+)`/)?.[1]??"",
    raw:s=>s.replace(/([\\*_~`|>])/g,"\\$1"),
    markdown:s=>s.replace(/(?:\*\*|__|~~|\|\||```\w*|`)/g,""),
    trim:s=>lines(s).map(l=>l.trimEnd()).join("\n").replace(/\n{3,}/g,"\n\n"),
    indent:s=>{
        const rows=lines(s),nonempty=rows.filter(l=>l.trim());
        const size=nonempty.length?Math.min(...nonempty.map(l=>l.search(/\S/))):0;
        return rows.map(l=>l.slice(size)).join("\n");
    },
    table:s=>lines(s).map((l,i)=>"| "+l.split(/[,\t]/).join(" | ")+" |"+(i?"":"\n|"+l.split(/[,\t]/).map(()=>" --- |").join(""))).join("\n"),
    align:s=>{
        const grid=lines(s).map(l=>l.split("|").slice(0,40).map(c=>c.trim()));
        const widths:number[]=[];
        for(const row of grid)row.forEach((cell,i)=>widths[i]=Math.max(widths[i]??0,cell.length));
        return grid.map(row=>row.map((cell,i)=>cell.padEnd(Math.min(widths[i],100))).join(" | ")).join("\n").slice(0,20000);
    },
    age:s=>date(snow(s.trim())),
    count:s=>[...s].length+" characters",
    reading:s=>words(s).length+" words · "+Math.ceil(words(s).length*60/220)+" seconds at 220 wpm",
    stat:s=>lines(s).length+" lines · "+words(s).length+" words · "+new TextEncoder().encode(s).length+" bytes",
    emoji:s=>unique(tags(s).map(t=>t[0])),
    emojiStats:s=>tags(s).length+" custom emoji · "+new Set(tags(s).map(t=>t[3])).size+" distinct",
    emojiNames:s=>tags(s).map(t=>":"+t[2]+":").join(" "),
    emojiDates:s=>tags(s).map(t=>t[2]+" · "+date(snow(t[3]))).join("\n"),
    encode:s=>encodeURIComponent(s),decode:s=>decodeURIComponent(s),
    b64:s=>btoa(String.fromCharCode(...new TextEncoder().encode(s))),
    un64:s=>new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0))),
    hex:s=>[...new TextEncoder().encode(s)].map(b=>b.toString(16).padStart(2,"0")).join(" "),
    json:s=>JSON.stringify(JSON.parse(s),null,2).slice(0,15000),
    rgb:s=>{
        const hex=s.match(/#([\da-f]{6})/i)?.[1];
        return hex?"rgb("+hex.match(/../g)!.map(x=>parseInt(x,16)).join(", ")+")":"";
    },
    maths:s=>{
        const m=s.trim().match(/^(-?\d+(?:\.\d+)?)\s*([+*/%-])\s*(-?\d+(?:\.\d+)?)$/);
        if(!m)return "";
        const a=+m[1],b=+m[3],result=({"+":a+b,"-":a-b,"*":a*b,"/":a/b,"%":a%b} as Record<string,number>)[m[2]];
        return Number.isFinite(result)?String(result):"";
    },
    turkish:s=>s.replaceAll("Ã§","ç").replaceAll("Ä±","ı").replaceAll("Ã¼","ü").replaceAll("ÅŸ","ş").replaceAll("Ã¶","ö").replaceAll("ÄŸ","ğ"),
    shake:s=>s.replace(/\byou\b/gi,"thou").replace(/\byour\b/gi,"thy").replace(/\bare\b/gi,"art").replace(/\bhave\b/gi,"hast"),
    cat:s=>s.replace(/now/gi,"meow").replace(/per/gi,"purr")+" 🐾",
    troll:s=>s.replace(/a/gi,"4").replace(/e/gi,"3").replace(/i/gi,"1").replace(/o/gi,"0"),
    question:s=>s.replace(/\?+/g,"❓"),
    timestamp:s=>s.replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g,(_,h,m)=>"<t:"+Math.floor(new Date().setHours(+h,+m,0,0)/1000)+":t>"),
    links:s=>unique(s.match(urls)??[]),
    domains:s=>unique((s.match(urls)??[]).map(u=>safeUrl(u)?.host??"").filter(Boolean))
};

export function format21(key:string,s:string,m:any){
    if(Object.hasOwn(transforms,key))return transforms[key](s);
    const author=m.author??{};
    const channel=ChannelStore.getChannel(m.channel_id);
    const gid=m.guild_id??channel?.guild_id;
    const guild=gid?GuildStore.getGuild(gid):null;
    const member=gid?GuildMemberStore.getMember(gid,author.id):null;
    const avatar=(size:number)=>author.getAvatarURL?.(null,size)??"";
    const created=snow(author.id);
    const sent=new Date(m.timestamp?.valueOf()??NaN);
    const files:any[]=m.attachments??[];
    const images=files.filter(f=>f.width&&!f.content_type?.startsWith("video/"));
    const embeds:any[]=m.embeds??[];
    const user=author.globalName||author.username||"";
    const jump="https://discord.com/channels/"+(gid||"@me")+"/"+m.channel_id+"/"+m.id;
    const gname=guild?.name??"";
    const cname=channel?.name??"Direct message";
    const roles:string[]=member?.roles??[];
    const media=files.map(f=>f.url);
    const fmt=(items:any[])=>items.filter(Boolean).join("\n");
    const voiceId=key.startsWith("voice")?SelectedChannelStore.getVoiceChannelId?.():undefined;
    const voice=()=>voiceId?Object.values(VoiceStateStore.getVoiceStatesForChannel(voiceId)??{}):[];
    const friends=()=>RelationshipStore.getFriendIDs();
    const statuses=()=>PresenceStore.getActivities(author.id).map(a=>a.name).filter(Boolean).join(", ");
    switch(key){
        case "voiceCount":return voice().length+" in current call";
        case "voiceRoom":return voiceId?ChannelStore.getChannel(voiceId)?.name??"Call":"Not connected";
        case "voiceNames":return voice().map(v=>UserStore.getUser(v.userId)?.username).filter(Boolean).join(", ");
        case "voiceMention":return voiceId?"<#"+voiceId+">":"";
        case "voiceLink":return voiceId?"https://discord.com/channels/"+(ChannelStore.getChannel(voiceId)?.guild_id||"@me")+"/"+voiceId:"";
        case "ping":return RTCConnectionStore.isConnected()?RTCConnectionStore.getLastPing()+" ms":"Not connected";
        case "friends":return friends().length+" friends";
        case "friendList":return friends().map(id=>UserStore.getUser(id)?.username??"").filter(Boolean).sort().join("\n");
        case "friend":return RelationshipStore.isFriend(author.id)?"Friends":"Not friends";
        case "activities":return statuses()||"No visible activities";
        case "status":return PresenceStore.getStatus(author.id)||"offline";
        case "guildTag":return author.primaryGuild?.tag??author.clan?.tag??"";
        case "channelMention":return "<#"+m.channel_id+">";
        case "authorMsg":return JSON.stringify({author:author.username,content:s,id:m.id,date:sent},null,2);
        case "attachmentInfo":return fmt(files.map(f=>f.content_type+" · "+f.filename));
        case "wordList":return unique(words(s).map(w=>w.toLowerCase()));
        case "emojiCode":return fmt(tags(s).map(t=>t[2]+" · "+t[3]));
        case "replySearch":return "from:"+author.id;
        case "timeStart":return date(new Date());
        case "emojiCount":return tags(s).length+" custom emoji";
        case "account":return date(created);
        case "days":return created?Math.floor((Date.now()-+created)/day)+" days old":"";
        case "profile":return fmt([user,"@"+author.username,author.id,date(created)]);
        case "bot":return user+(author.bot?" · bot":" · user")+(m.webhook_id?" · webhook":"");
        case "joined":return date(member?.joinedAt?new Date(member.joinedAt):null);
        case "nickname":return fmt([member?.nick,user,author.username]);
        case "roles":return roles.map(r=>"<@&"+r+">").join(" ");
        case "roleIds":return roles.join("\n");
        case "color":return member?.colorString??"";
        case "owner":return guild?.ownerId===author.id?"Server owner":guild?"Not the server owner":"";
        case "server":return fmt([gname,gid,date(snow(gid)),guild?.description]);
        case "serverDate":return date(snow(gid));
        case "serverId":return gid??"";
        case "serverIcon":return guild?.icon?"https://cdn.discordapp.com/icons/"+gid+"/"+guild.icon+".png?size=1024":"";
        case "servers":return String(Object.keys(GuildStore.getGuilds()).length)+" servers";
        case "serverList":return Object.values(GuildStore.getGuilds()).map(g=>g.name).sort().join("\n");
        case "channel":return fmt([cname,channel?.topic,m.channel_id,date(snow(m.channel_id))]);
        case "channelDate":return date(snow(m.channel_id));
        case "channelId":return m.channel_id;
        case "channelPath":return fmt([gname,"#"+cname,channel?.topic]);
        case "topic":return channel?.topic??"";
        case "avatar":return avatar(2048);
        case "smallAvatar":return avatar(256);
        case "avatarMd":return "!["+user+"]("+avatar(1024)+")";
        case "banner":return author.banner?"https://cdn.discordapp.com/banners/"+author.id+"/"+author.banner+".png?size=2048":"";
        case "uid":return author.id;
        case "username":return author.username;
        case "userUrl":return "https://discord.com/users/"+author.id;
        case "mention":return "<@"+author.id+">";
        case "msgId":return m.id;
        case "jump":return jump;
        case "urlMd":return "["+user+" · "+cname+"]("+jump+")";
        case "reply":return m.messageReference?.message_id?"https://discord.com/channels/"+(gid||"@me")+"/"+m.channel_id+"/"+m.messageReference.message_id:"";
        case "stamp":return date(sent);
        case "clock":return new Date().toLocaleTimeString();
        case "utc":return new Date().toUTCString();
        case "world":return ["Europe/London","Asia/Tokyo","America/New_York","Australia/Sydney"].map(timeZone=>timeZone+" · "+new Date().toLocaleTimeString([],{timeZone})).join("\n");
        case "unix":return Number.isFinite(+sent)?String(Math.floor(+sent/1000)):"";
        case "local":return Number.isFinite(+sent)?"<t:"+Math.floor(+sent/1000)+":F>":"";
        case "edited":return m.editedTimestamp?date(new Date(m.editedTimestamp.valueOf())):"Unedited";
        case "elapsed":return Number.isFinite(+sent)?Math.floor((Date.now()-+sent)/1000)+" seconds ago":"";
        case "react":return fmt((m.reactions??[]).map((r:any)=>r.emoji?.name+" · "+r.count));
        case "sticker":return fmt((m.stickerItems??m.sticker_items??[]).map((i:any)=>"https://cdn.discordapp.com/stickers/"+i.id+".png"));
        case "files":return fmt(media);
        case "images":return fmt(images.map(f=>f.url));
        case "video":return fmt(files.filter(f=>f.content_type?.startsWith("video/")).map(f=>f.url));
        case "audio":return fmt(files.filter(f=>f.content_type?.startsWith("audio/")).map(f=>f.url));
        case "gif":return fmt([...media,...s.match(urls)??[]].filter(u=>/\.gif\b|tenor\.com|giphy\.com/i.test(u)));
        case "imageSize":return fmt(images.map(f=>f.filename+" · "+f.width+"×"+f.height));
        case "fileSize":return fmt(files.map(f=>f.filename+" · "+Math.ceil(f.size/1024)+" KiB"));
        case "fileNames":return fmt(files.map(f=>f.filename));
        case "attachmentMd":return fmt(files.map(f=>"["+f.filename+"]("+f.url+")"));
        case "media":return fmt([...media,...embeds.map(e=>e.url)]);
        case "embedText":return fmt(embeds.map(e=>fmt([e.rawTitle,e.rawDescription,e.url])));
        case "embedUrls":return fmt(embeds.map(e=>e.url));
        case "track":return embeds.find(e=>e.rawTitle)?.rawTitle??"";
        case "quoted":return "**"+user+"** · "+date(sent)+"\n"+transforms.quote(s);
        case "quoteLink":return transforms.quote(s)+"\n[Source]("+jump+")";
        case "log":return "["+date(sent)+"] "+user+": "+s;
        case "txt":return fmt([cname,date(sent),user,s,...media]);
        case "jsonMsg":return JSON.stringify({channel:cname,author:user,text:s,time:sent,attachments:media},null,2);
        case "md":return "## "+cname+"\n\n"+transforms.quote(s)+"\n\n— "+user;
        case "csv":return [sent.toISOString(),user,s].map(v=>'"'+v.replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(",");
        case "card":return JSON.stringify({username:author.username,displayName:user,id:author.id,avatar:avatar(512)},null,2);
        case "draft":return s;
        case "dm":return "https://discord.com/users/"+UserStore.getCurrentUser()?.id;
        default:throw Error("Unknown data adapter "+key);
    }
}

const note=(text:string)=>showToast({text});
const copy=(s:string)=>void copyWithToast(s).catch(()=>note("Clipboard unavailable"));
const sites:Record<string,string>={
    google:"https://www.google.com/search?q=",bing:"https://www.bing.com/search?q=",github:"https://github.com/search?q=",
    translate:"https://translate.google.com/?sl=auto&tl=en&op=translate&text=",bingTranslate:"https://www.bing.com/translator?from=auto&to=en&text=",
    deepl:"https://www.deepl.com/translator#auto/en/",giphy:"https://giphy.com/search/",tenor:"https://tenor.com/search/",
    spotify:"https://open.spotify.com/search/",ytmusic:"https://music.youtube.com/search?q=",lyrics:"https://genius.com/search?q=",
    youtube:"https://www.youtube.com/results?search_query=",steam:"https://store.steampowered.com/search/?term=",
    weather:"https://www.google.com/search?q=weather+",twitch:"https://www.twitch.tv/search?term=",
    urban:"https://www.urbandictionary.com/define.php?term=",wiki:"https://en.wikipedia.org/wiki/Special:Search?search=",
    reddit:"https://www.reddit.com/search/?q=",duck:"https://duckduckgo.com/?q=",jisho:"https://jisho.org/search/",
    maps:"https://www.google.com/maps/search/?api=1&query=",wolfram:"https://www.wolframalpha.com/input?i=",
    tiktok:"https://www.tiktok.com/search?q=",images:"https://www.google.com/search?tbm=isch&q=",
    anime:"https://myanimelist.net/anime.php?q=",emojipedia:"https://emojipedia.org/search?q="
};
function selection(id:string){
    const sel=window.getSelection();
    const row=document.getElementById("message-content-"+id);
    return sel&&row&&row.contains(sel.anchorNode)&&row.contains(sel.focusNode)?sel.toString().trim().slice(0,1000):"";
}
function selectedMessage(id:string){
    return document.getElementById("message-content-"+id)?.closest('[id^="chat-messages-"]');
}
function mediaAction(action:string,id:string,restore:Map<HTMLVideoElement,()=>void>){
    const video=selectedMessage(id)?.querySelector("video");
    if(!video)return note("Open a video in this message first");
    if(!restore.has(video)){
        const {loop,playbackRate,muted}=video;
        const fit=video.style?.objectFit;
        if(action==="loop")restore.set(video,()=>{video.loop=loop;});
        if(action==="speed")restore.set(video,()=>{video.playbackRate=playbackRate;});
        if(action==="mute")restore.set(video,()=>{video.muted=muted;});
        if(action==="fit")restore.set(video,()=>{video.style.objectFit=fit;});
    }
    switch(action){
        case "loop":video.loop=!video.loop;break;
        case "speed":video.playbackRate=video.playbackRate>=2?1:video.playbackRate+.25;break;
        case "pip":void video.requestPictureInPicture().catch(()=>note("Picture-in-picture unavailable"));break;
        case "fit":video.style.objectFit=video.style.objectFit==="cover"?"contain":"cover";break;
        case "pause":if(video.paused)void video.play().catch(()=>note("Playback unavailable"));else video.pause();break;
        case "mute":video.muted=!video.muted;break;
    }
}

function installRecipe(name:string,{op,value,label:caption}:Recipe){
    const saved=new Map<string,string>();
    const timers=new Set<number>();
    const marked=new Set<Element>();
    const restore=new Map<HTMLVideoElement,()=>void>();
    let enabled=true;
    const remove=registerMessageTool(name,(children,{message:m})=>{
        if(!enabled||!m||m.blocked)return;
        const add=(title:string,run:()=>void)=>{
            children.push(<Menu.MenuItem id={"hc21-"+name+"-"+children.length} label={name+" · "+title} action={()=>{
                if(!enabled)return;
                try{run();}catch{note(name+" could not use this message");}
            }}/>);
        };
        const original=label(m.content);
        const chosen=(op==="search"||op==="copy"||op==="preview"||op==="draft"||op==="speak")?selection(m.id):"";
        const text=chosen||original.slice(0,8000);
        const preview=(s:string)=>previewText(name,m.channel_id,m.id,original,s);
        if(op==="search"&&!chosen)return;
        const get=(arg:string)=>format21(arg,text,m);
        if(op==="collection"){
            const id=label(m.id);
            add(saved.has(id)?"Forget item":caption,()=>{
                if(saved.delete(id))return;
                const entry=value.split("+").map(get).filter(Boolean).join("\n");
                if(!entry)return note("No matching content");
                if(saved.size>=50)saved.delete(saved.keys().next().value!);
                saved.set(id,entry.slice(0,3000));note(name+" · "+saved.size+" saved this session");
            });
            if(saved.size)add("View session list",()=>preview([...saved.values()].join("\n\n").slice(0,16000)));
            if(saved.size)add("Copy list",()=>copy([...saved.values()].join("\n")));
            return;
        }
        if(op==="timer"){
            add(caption,()=>{
                if(timers.size>=20)return note("Reminder limit reached");
                const timer=window.setTimeout(()=>{timers.delete(timer);if(enabled)note(name+" · "+original.slice(0,120));},Number(value)*60000);
                timers.add(timer);note("Reminder set for "+value+" minutes");
            });
            return;
        }
        if(op==="video"){add(caption,()=>mediaAction(value,m.id,restore));return;}
        if(op==="mark"){
            add(caption,()=>{
                const el=selectedMessage(m.id);
                if(!el)return;
                const attr="data-hc21-"+value;
                for(const old of marked)if(!old.isConnected)marked.delete(old);
                if(el.toggleAttribute(attr))marked.add(el);else marked.delete(el);
            });
            return;
        }
        if(op==="site"){
            add(caption,()=>window.open(value==="instagram"?"https://www.instagram.com/":"https://www.tiktok.com/","_blank","noopener,noreferrer"));
            return;
        }
        if(op==="search"||op==="track"){
            const query=op==="track"?get("track"):chosen;
            if(query)add(caption,()=>window.open(sites[value]+encodeURIComponent(query.slice(0,600)),"_blank","noopener,noreferrer"));
            return;
        }
        if(op==="speak"){
            add(caption,()=>{
                const utterance=new SpeechSynthesisUtterance(text.slice(0,1000));
                utterance.rate=Number(value);
                const voice=speechSynthesis.getVoices().find(v=>v.localService);
                if(!voice)return note("Local voice unavailable");
                utterance.voice=voice;speechSynthesis.speak(utterance);
            });
            return;
        }
        add(caption,()=>{
            const result=value.split("+").map(get).filter(Boolean).join("\n");
            if(!result)return note("No compatible content in this message");
            switch(op){
                case "preview":preview(result);break;
                case "copy":copy(result);break;
                case "draft":if(SelectedChannelStore.getChannelId()===m.channel_id)insertTextIntoChatInputBox(result);break;
                case "file":saveFile(new File([result],name+"-"+m.id+({md:".md",jsonMsg:".json",card:".json"}[value]??".txt"),{type:"text/plain"}));break;
                case "open":{
                    const url=safeUrl(result.split("\n")[0]);
                    if(!url||url.protocol!=="https:")return note("No HTTPS link available");
                    window.open(url.href,"_blank","noopener,noreferrer");break;
                }
            }
        });
    });
    const style=document.createElement("style");
    if(op==="mark"){
        style.textContent="[data-hc21-"+value+"]{"+({hide:"display:none!important",blur:"filter:blur(10px)",highlight:"outline:2px solid var(--text-link)",pin:"border-inline-start:4px solid gold",fade:"opacity:.25"}[value])+"}";
        document.head.append(style);
    }
    return ()=>{
        enabled=false;remove();style.remove();
        timers.forEach(id=>clearTimeout(id));
        marked.forEach(el=>el.removeAttribute("data-hc21-"+value));
        for(const undo of restore.values())undo();
        restore.clear();saved.clear();marked.clear();
    };
}

export function activate21(name:string,source:string){
    if(!Object.hasOwn(recipesByName,name)||!source.trim())throw Error("Unknown package definition");
    const recipe=recipesByName[name];
    if(recipe.op==="css"){
        const style=document.createElement("style");
        style.dataset.hc21=name;
        style.textContent=recipe.value;
        document.head.append(style);
        if(!style.sheet?.cssRules.length){style.remove();throw Error("Invalid interface rule");}
        return ()=>style.remove();
    }
    return installRecipe(name,recipe);
}
