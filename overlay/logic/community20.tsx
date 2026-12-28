// SPDX-License-Identifier: GPL-3.0-or-later
import { copyWithToast } from "@utils/discord";
import { saveFile } from "@utils/web";
import { ChannelStore, GuildStore, Menu, React, showToast } from "@webpack/common";
import { registerMessageTool, previewText } from "./messageTools";
import { interface20 } from "./interface20";

const mirrors:Record<string,Record<string,string>>={
    FixInstagramLinks:{"instagram.com":"ddinstagram.com"},
    FixTwitterLinks:{"x.com":"fxtwitter.com"},
    SocialMediaLinkConverter:{"threads.net":"vxthreads.net","clips.twitch.tv":"clips.fxtwitch.tv","pixiv.net":"phixiv.net"},
    FixSocialMediaEmbeds:{"reddit.com":"vxreddit.com","twitter.com":"fxtwitter.com"},
    EmbedFixer:{"tumblr.com":"tpmblr.com","deviantart.com":"fixdeviantart.com"},
    FixLinkEmbeds:{"bsky.app":"fxbsky.app","tiktok.com":"tnktok.com"},
    FixSocialMediaEmbed:{"x.com":"fixupx.com","tiktok.com":"kktiktok.com"}
};
const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const codes=".- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- .- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --.. ----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----.".split(" ");
const digits="zero one two three four five six seven eight nine".split(" ");
const links=/https?:\/\/[^\s<>]+/gi;
function mathematical(input:string,bold:boolean){
    return input.replace(/[a-z]/gi,c=>String.fromCodePoint((bold?0x1d400:0x1d670)+(c<"a"?c.charCodeAt(0)-65:c.charCodeAt(0)-71)));
}
export function convert20(name:string,input:string,source:string){
    const sites=mirrors[name];
    if(sites){
        const converted=input.replace(links,raw=>{
            try{
                const url=new URL(raw);
                const replacement=sites[url.hostname.replace(/^www\./,"")];
                if(!replacement||url.username||url.password||url.port||!source.includes(replacement.split(".")[0]))return raw;
                url.hostname=replacement;
                return url.href;
            }catch{return raw;}
        });
        return converted===input?"":converted;
    }
    switch(name){
        case "TextNormalizer":return input.replace(/[！-～　]/g,c=>c==="　"?" ":String.fromCharCode(c.charCodeAt(0)-0xfee0));
        case "Emojify":return input.replace(/[a-z0-9]/gi,c=>/\d/.test(c)?":"+digits[+c]+":":":regional_indicator_"+c.toLowerCase()+":");
        case "QuickDateTime":return /^\d{1,10}$/.test(input.trim())?"<t:"+input.trim()+":F>":"";
        case "KittenSpeak":return input.replace(/[lr]/g,"w").replace(/[LR]/g,"W")+" meow~";
        case "BetterMorseCode":return /^[.\- /]+$/.test(input)?input.trim().split(/\s+/).map(c=>c==="/"?" ":alphabet[codes.indexOf(c)]??"?").join(""):
            [...input.toUpperCase()].map(c=>c===" "?"/":codes[alphabet.indexOf(c)]??"?").join(" ");
        case "Zalgo":return input.replace(/\p{L}/gu,c=>c+"\u0315\u0325");
        case "RemoveEmbed":return input.replace(/(?<!<)https?:\/\/[^\s<>]+/gi,url=>"<"+url+">");
        case "UnicodeTextOptions":return mathematical(input,true);
        case "MessageTrimmer":return [...input].slice(0,-1).join("");
        default:return "";
    }
}
const search:Record<string,string>={
    SearchDuckDuckGo:"https://duckduckgo.com/?q=",YouTubeSearch:"https://www.youtube.com/results?search_query=",
    SpotifySearch:"https://open.spotify.com/search/",DeepLTranslate:"https://www.deepl.com/translator#auto/en/"
};
const perMessage:Record<string,string>={
    HideMessageLocal:":not(:hover):not(:focus-within){filter:blur(12px)}",
    MessageHider:' [id^="message-content-"]{display:none!important}',
    CollapseEmbeds:' [id^="message-accessories-"]{display:none!important}',
    SuppressEmbeds:' [class*="embedWrapper_"]{display:none!important}',
    HideAvatars:' [class*="avatar_"]{visibility:hidden!important}'
};
const actions=new Set(("CopyAvatarURL SpotifyLinks BetterTimestamps ProfileLink SteamAppLinks CopyTextOnHighlight CopyChannelName RelativeTimestamps BackToTop CopyProfile LinkGuard HideNicks MentionChannels ScrollToLatest LinkSaver CopyWithFormatting LinkAvatar InsertTimestamps EmbedCopy CopyRawMessage EmojiSaver CopyGIFLink HideForMe ServerCounter SpotifyToAppleMusic BetterRelativeTimestamps CompleteTimestamps CopyReactions ReverseImageLookup ExportToMarkdown InsertTimestamp ReverseImageGoogle HighResProfileImages").split(" "));
const open=(url:string)=>window.open(url,"_blank","noopener,noreferrer");
const copy=(text:string)=>void copyWithToast(text).catch(()=>showToast({text:"Clipboard unavailable"}));
const info=(text:string)=>showToast({text});
function inspect(raw:string){
    try{
        const u=new URL(raw);
        const host=u.hostname;
        const flags=[u.username||u.password?"embedded credentials":"",host.includes("xn--")?"internationalized domain":"",
            /discord|paypal|steampowered/.test(host)&&!/(^|\.)(discord\.com|discord\.gg|paypal\.com|steampowered\.com)$/.test(host)?"check brand spelling":""];
        return host+" · "+(flags.filter(Boolean).join(", ")||"No matching warning rules");
    }catch{return "Invalid address";}
}
export function activate20(name:string,kind:string,source:string){
    if(!source.trim())throw Error("Empty source");
    if(kind==="Interface"&&!actions.has(name)&&!perMessage[name])return interface20(name);
    if(kind!=="Text"&&!actions.has(name)&&!perMessage[name]&&!search[name])throw Error("Unknown action");
    const style=document.createElement("style");
    style.dataset.hc20=name;
    const hidden=new Set<string>();
    let active=true;
    const release=registerMessageTool(name,(children,{message:m})=>{
        if(!active||!m||m.blocked)return;
        const original=String(m.content??"");
        const selection=window.getSelection();
        const anchor=selection?.anchorNode;
        const row=(anchor instanceof Element?anchor:anchor?.parentElement)?.closest('[id^="message-content-"]');
        const selected=row?.id==="message-content-"+m.id&&row.contains(selection?.focusNode??null)
            ? selection?.toString().trim().slice(0,4000)??"" : "";
        const text=(selected||original).slice(0,8000);
        const author=m.author??{};
        const username=author.globalName||author.username||"Unknown";
        const avatar=["CopyAvatarURL","LinkAvatar","CopyProfile","ProfileLink","HighResProfileImages"].includes(name)
            ? author.getAvatarURL?.(null,name==="HighResProfileImages"?4096:1024)??"" : "";
        const urls=text.match(links)??[];
        const files:any[]=m.attachments??[];
        const image=files.find(f=>f.width&&/^https:\/\/(?:cdn\.discordapp\.com|media\.discordapp\.net)\//.test(f.url))?.url;
        const embeds:any[]=m.embeds??[];
        const date=new Date(m.timestamp?.valueOf()??NaN);
        const seconds=Math.floor(+date/1000);
        const preview=(out:string)=>previewText(name,m.channel_id,m.id,original,out);
        const add=(label:string,run:()=>unknown)=>{
            children.push(<Menu.MenuItem id={"hc20-"+name+"-"+children.length} label={name+" · "+label} action={()=>{
                if(!active)return;
                try{run();}catch{info("Could not run "+name);}
            }}/>);
        };
        const offer=(label:string,out:string)=>{if(out)add(label,()=>copy(out));};
        if(kind==="Text"){
            if(!text)return;
            const out=convert20(name,text,source);
            if(out&&out!==text){
                add("Preview",()=>preview(out));
                offer("Copy result",out);
            }
            if(name==="UnicodeTextOptions")offer("Copy monospace",mathematical(text,false));
            if(name==="MessageTrimmer")for(const n of [3,5,10])offer("Trim "+n,[...text].slice(0,-n).join(""));
            return;
        }
        if(search[name]){
            if(selected)add("Open selected text externally",()=>open(search[name]+encodeURIComponent(selected.slice(0,750))));
            return;
        }
        if(perMessage[name]||name==="HideForMe"){
            if(!/^\d+$/.test(m.id))return;
            add("Hide locally until disabled",()=>{
                const row='[id="chat-messages-'+m.channel_id+'-'+m.id+'"]';
                if(!/^\d+$/.test(m.channel_id))return;
                if(name==="HideForMe"){
                    for(const el of document.querySelectorAll('[id^="chat-messages-'+m.channel_id+'-"]')){
                        if(/^chat-messages-\d+-\d+$/.test(el.id))hidden.add("#"+el.id+"{display:none!important}");
                    }
                }else if(name==="HideAvatars"&&/^\d+$/.test(author.id)){
                    hidden.add('[id^="chat-messages-"] img[class*="avatar_"][src*="/avatars/'+author.id+'/"]{visibility:hidden!important}');
                }else hidden.add(row+perMessage[name]);
                style.textContent=[...hidden].join("\n");
                if(!style.isConnected)document.head.append(style);
            });
            return;
        }
        switch(name){
            case "CopyAvatarURL":offer("Copy avatar URL",avatar);break;
            case "ProfileLink":offer("Copy profile media",[avatar,author.banner&&/^\d+$/.test(author.id)?"https://cdn.discordapp.com/banners/"+author.id+"/"+author.banner+".png?size=2048":""].filter(Boolean).join("\n"));break;
            case "HighResProfileImages":case "LinkAvatar":if(/^https:\/\//.test(avatar))add("Open avatar",()=>open(avatar));break;
            case "CopyProfile":offer("Copy profile",[username,author.username,avatar].filter(Boolean).join("\n"));break;
            case "HideNicks":add("Show account names",()=>preview(username+" (@"+author.username+")"));break;
            case "CopyTextOnHighlight":offer("Copy selection",selected);break;
            case "CopyChannelName":offer("Copy name",ChannelStore.getChannel(m.channel_id)?.name??"");break;
            case "MentionChannels":offer("Copy mention","<#"+m.channel_id+">");break;
            case "CopyRawMessage":offer("Copy raw text",original);break;
            case "CopyWithFormatting":offer("Copy attributed quote","**"+username+"**\n"+original.replace(/^/gm,"> ")+"\nhttps://discord.com/channels/"+(m.guild_id||ChannelStore.getChannel(m.channel_id)?.guild_id||"@me")+"/"+m.channel_id+"/"+m.id);break;
            case "EmbedCopy":if(embeds.length)add("Copy embeds",()=>copy(JSON.stringify(embeds,null,2)));break;
            case "CopyReactions":offer("Copy totals",(m.reactions??[]).map((r:any)=>r.emoji.name+" × "+r.count).join("\n"));break;
            case "EmojiSaver":offer("Copy emoji URLs",[...text.matchAll(/<(a?):\w+:(\d+)>/g)].map(([,a,id])=>"https://cdn.discordapp.com/emojis/"+id+(a?".gif":".png")).join("\n"));break;
            case "CopyGIFLink":offer("Copy GIF",[...files.map(f=>f.url),...urls].find(u=>/\.gif(?:$|\?)|^https:\/\/(?:www\.)?(?:tenor|giphy)\.com\//i.test(u))??"");break;
            case "LinkGuard":if(urls.length)add("Inspect domains locally",()=>preview(urls.map(inspect).join("\n")));break;
            case "LinkSaver":if(urls.length)add("Save first URL",()=>saveFile(new File([urls[0]!],"link-"+m.id+".txt",{type:"text/plain"})));break;
            case "ExportToMarkdown":add("Save Markdown",()=>saveFile(new File([["## "+username,original,...files.map(f=>f.url),...embeds.map(e=>e.rawDescription||e.description)].filter(Boolean).join("\n\n")],"message-"+m.id+".md",{type:"text/markdown"})));break;
            case "ServerCounter":add("Show joined servers",()=>preview("Servers · "+Object.keys(GuildStore.getGuilds()).length));break;
            case "ScrollToLatest":case "BackToTop":add("Scroll loaded history",()=>{
                const list=document.querySelector('[data-list-id="chat-messages"]');
                (name==="BackToTop"?list?.firstElementChild:list?.lastElementChild)?.scrollIntoView({block:name==="BackToTop"?"start":"end"});
            });break;
            case "InsertTimestamps":for(const format of ["t","T"])add("Copy time ("+format+")",()=>copy("<t:"+Math.floor(Date.now()/1000)+":"+format+">"));break;
            case "InsertTimestamp":{
                const local=/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d$/.test(text)?Date.parse(text.replace(" ","T")):NaN;
                if(Number.isFinite(local))offer("Copy selected date","<t:"+Math.floor(local/1000)+":F>");
                break;
            }
            case "CompleteTimestamps":if(Number.isFinite(seconds))offer("Copy UTC",date.toISOString());break;
            case "RelativeTimestamps":if(Number.isFinite(seconds))offer("Copy relative time","<t:"+seconds+":R>");break;
            case "BetterRelativeTimestamps":case "BetterTimestamps":
                if(Number.isFinite(seconds)){
                    add("Preview time",()=>preview(date.toLocaleString()+" · "+new Intl.RelativeTimeFormat().format(Math.round((+date-Date.now())/60000),"minute")));
                    if(name==="BetterRelativeTimestamps")offer("Copy relative time","<t:"+seconds+":R>");
                }break;
            case "ReverseImageLookup":case "ReverseImageGoogle":if(image)add("Send image URL to "+(name==="ReverseImageLookup"?"TinEye":"Google Lens"),()=>open((name==="ReverseImageLookup"?"https://tineye.com/search?url=":"https://lens.google.com/uploadbyurl?url=")+encodeURIComponent(image)));break;
            case "SpotifyLinks":{
                const match=text.match(/https:\/\/open\.spotify\.com\/(track|album)\/([a-zA-Z0-9]+)/);
                if(match)add("Open in Spotify",()=>open("spotify:"+match[1]+":"+match[2]));
                break;
            }
            case "SteamAppLinks":{
                const id=text.match(/https:\/\/store\.steampowered\.com\/app\/(\d+)/)?.[1];
                if(id)add("Open in Steam",()=>open("steam://store/"+id));
                break;
            }
            case "SpotifyToAppleMusic":{
                const track=embeds.find(e=>/^https:\/\/open\.spotify\.com\/track\//.test(e.url));
                if(track?.rawTitle)add("Search Apple Music",()=>open("https://music.apple.com/us/search?term="+encodeURIComponent(track.rawTitle)));
            }
        }
    });
    return ()=>{active=false;release();style.remove();};
}
