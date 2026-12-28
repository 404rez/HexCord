// SPDX-License-Identifier: GPL-3.0-or-later
// Locally authored rules. Never inject remote CSS or execute downloaded code.
import { addContextMenuPatch, removeContextMenuPatch } from "@api/ContextMenu";
import { Menu, React } from "@webpack/common";

const chat = '[class*="chatContent_"]';
const server = '[class*="guilds_"]';
const sidebar = '[class*="sidebarList_"]';
const member = '[class*="membersWrap_"]';
const hidden = (selector:string) => selector + "{display:none!important}";
const collapse = (selector:string) => selector + ':not(:hover):not(:focus-within){width:12px!important;min-width:12px!important;overflow:hidden!important}';
const rules:Record<string,string> = {
    ChatCurtain: chat + ':not(:hover):not(:focus-within) [data-list-id="chat-messages"]{opacity:0!important}',
    HideMuteSoundboardIcon: hidden('svg:has(path[d^="M3.86 8.86"])'),
    NoModalAnimation: '[role="dialog"],[class*="layer_"]:has(>[role="dialog"]){animation:none!important;transition:none!important}',
    RemoveGiftButton: hidden('form button[aria-label*="gift" i]'),
    HideBlockedMessages: hidden('[class*="blockedSystemMessage_"],[class*="groupStart_"]:has([class*="blockedSystemMessage_"])'),
    HideVoiceVibes: hidden('[class*="channelStatus_"] img,[class*="voiceChannel_"] [class*="vibe"],[class*="voiceChannelVibe"]'),
    HideTime: hidden('[id^="chat-messages-"] time'),
    HideServersChannels: collapse(server)+collapse(sidebar),
    RemoveChatButtonsRedux: hidden('form button:is([aria-label*="gif" i],[aria-label*="sticker" i])'),
    HideSidebarPro: collapse(sidebar),
    HideMemberStatus: hidden('[class*="member_"] :is([class*="activity_"],[class*="subText_"])'),
    HideMenuIcons: hidden('[class*="privateChannels_"] [class*="linkButtonIcon_"]'),
    StreamBlur: 'body:has([class*="privateChannels_"]) [id^="chat-messages-"]:not(:hover):not(:focus-within){filter:blur(7px)}',
    BiggerEmojis: '[id^="message-content-"] img.emoji{width:48px!important;height:48px!important}',
    RemoveTitlebar: hidden('[class*="bar_"] [class*="title_"]:not(:has(button))'),
    SidebarCollapso: collapse(member),
    HideDisabledEmojis: hidden('[class*="emojiItemDisabled"],[class*="emojiPicker"] [aria-disabled="true"]'),
    BlurMediasToggle: '[id^="chat-messages-"] :is(video,[class*="imageWrapper_"]):not(:hover):not(:focus-within){filter:blur(14px)}',
    HideGiftButton: hidden('form [aria-label*="gift" i],[role="toolbar"] [aria-label*="gift" i]'),
    ButtonFilter: hidden('form [aria-label*="apps" i],[role="toolbar"] [aria-label*="super react" i]'),
    HideOthersActivity: hidden(':is([class*="peopleListItem_"],[class*="userProfile"]) [class*="activity"]'),
    UsernameFontFix: '[id^="message-username-"] [class*="username_"]{font-family:var(--font-primary,sans-serif)!important}',
    RemoveSidebar: hidden(member),
    HideChannels: hidden('#channels,[class*="privateChannels_"] [data-list-id="private-channels"]'),
    PluneSpoiler: '[class*="spoilerContent_"][class*="hidden_"]{pointer-events:none!important}',
    HideSoundboardMuteIcon: hidden('[class*="voiceUser_"] svg:has(path[d^="M3.86 8.86"])'),
    CompactDMBar: sidebar+':has([class*="privateChannels_"]){width:210px!important;min-width:0!important}[class*="privateChannels_"] [class*="channel_"]{margin-block:0!important;max-height:38px}',
    MediaHider: hidden('[id^="chat-messages-"] :is([class*="attachment_"],[class*="messageAttachment_"],[class*="imageWrapper_"],video,[class*="embedMedia_"])'),
    HideStreamPreview: hidden('[class*="tile_"]:has([aria-label*="your stream" i]),[class*="localStreamPreview"],[class*="previewWrapper_"]:has(video[muted])'),
    CompactGuilds: server+' [class*="listItem_"]{margin-bottom:1px!important;zoom:.82}',
    RemovableChatButtons: hidden('form [class*="emojiButton_"],form button[aria-label*="emoji" i]'),
    HideSidebarButton: hidden('[class*="privateChannels_"] li:has(a:is([href="/store"],[href="/shop"]))'),
    HideDiscordDecorations: hidden('[class*="avatarDecoration"],[class*="clanTag_"],[class*="guildTag_"]'),
    HideTyping: hidden('[class*="typing_"],[class*="typingIndicator_"]'),
    HideSystemMessages: hidden('[id^="chat-messages-"]:has([class*="systemMessage_"]),[data-list-id="chat-messages"] [class*="divider_"]'),
    HideMutedDMs: hidden('[class*="privateChannels_"] li:has([class*="muted_"])'),
    BetterLinks: '[id^="message-content-"] a[href]{text-decoration:underline!important;padding:1px 4px;border-radius:4px;background:var(--background-mod-subtle, #8882)}',
    RemoveMentions: hidden('[class*="unreadMentionsBar"],[class*="mentionsBadge_"]'),
    UsableEmojisOnly: hidden('[class*="sticker"] [aria-disabled="true"],[class*="emojiItemDisabled"],[class*="expressionPicker"] [class*="locked_"]')
};

let placeholder="Write a message…";
export const getPlaceholder=()=>placeholder;
export function changePlaceholder(value:string){
    placeholder=value.slice(0,120);
    document.querySelectorAll("[data-hc-custommessageplaceholder]").forEach(el=>el.setAttribute("data-hc-custommessageplaceholder",placeholder));
}

const dynamic:Record<string,[string,string,(el:Element)=>string]> = {
    DashReplacer:['[class*="linkTop_"] :is([class*="overflow_"],[class*="name_"]),[class*="titleWrapper_"] h1',
        'font-size:0!important} &::after{content:attr(data-hc-dashreplacer);font-size:15px', el=>el.textContent?.replaceAll("-"," ")??""],
    ShowRealLink:['[id^="message-content-"] a[href^="http"]',
        'overflow-wrap:anywhere} &::after{content:" (" attr(data-hc-showreallink) ")";font-size:.88em', el=>el.textContent===el.getAttribute("href")?"":el.getAttribute("href")??""],
    GreenText:['[id^="message-content-"]','color:#789922!important',el=>el.textContent?.startsWith(">")?"yes":""],
    HideDefaultGifCategories:['#gif-picker [role="button"]:has([class*="categoryName"])','display:none!important',
        el=>/favorite|folder|favourite/i.test(el.textContent??"")||el.closest('[class*="folder" i]')?"":"hide"],
    CurrentTime:['[class*="title_"] [class*="toolbar_"]','display:flex} &::before{content:attr(data-hc-currenttime);white-space:nowrap;margin-right:8px',()=>new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})],
    CustomMessagePlaceholder:['form [class*="placeholder_"]','font-size:0!important} &::before{content:attr(data-hc-custommessageplaceholder);font-size:16px',getPlaceholder]
};

const targets:Record<string,[string,(props:any)=>string,(id:string)=>string]>={
    HideServers:["guild-context",p=>p.guild?.id,id=>'[data-list-item-id="guildsnav___'+id+'"]'],
    HideSelectedFriends:["user-context",p=>p.user?.id,id=>'[class*="peopleListItem_"]:has(img[src*="/avatars/'+id+'/"]),[data-list-item-id="people-list___'+id+'"]'],
    HideDMs:["gdm-context",p=>[1,3].includes(p.channel?.type)?p.channel.id:"",id=>'[class*="privateChannels_"] li:has(a[href="/channels/@me/'+id+'"])']
};
export function interface20(name:string) {
    const style=document.createElement("style");
    style.dataset.hc20=name;
    if (Object.hasOwn(rules,name)) {
        style.textContent=rules[name];
        document.head.append(style);
        return ()=>style.remove();
    }
    if (Object.hasOwn(targets,name)) {
        const [nav,get,selector]=targets[name];
        const ids=new Set<string>();
        const patch:Parameters<typeof addContextMenuPatch>[1]=(children,props)=>{
            const id=get(props);
            if (!/^\d+$/.test(id)) return;
            children.push(<Menu.MenuItem id={"hc-"+name} label={"Hide locally · "+name} action={()=>{
                ids.add(id);
                style.textContent=hidden([...ids].map(selector).join(","));
            }}/>);
        };
        const menus=name==="HideDMs"?[nav,"user-context"]: [nav];
        menus.forEach(key=>addContextMenuPatch(key,patch));
        document.head.append(style);
        return ()=>{menus.forEach(key=>removeContextMenuPatch(key,patch));style.remove();};
    }
    if (!Object.hasOwn(dynamic,name)) throw Error("Unknown interface adapter");
    const [selector,css,value]=dynamic[name];
    const attr="data-hc-"+name.toLowerCase();
    const marker="["+attr+"]";
    style.textContent=marker+"{"+css.replace("&",marker)+"}";
    document.head.append(style);
    const scan=()=>{
        for (const el of document.querySelectorAll(selector)) {
            const result=value(el);
            if(result||name==="CustomMessagePlaceholder") el.setAttribute(attr,result);
            else el.removeAttribute(attr);
        }
    };
    let frame=0;
    const observer=new MutationObserver(()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;scan();});});
    observer.observe(document.body,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:["href"]});
    const timer=name==="CurrentTime"?window.setInterval(scan,10000):0;
    scan();
    return ()=>{
        observer.disconnect();cancelAnimationFrame(frame);clearInterval(timer);style.remove();
        document.querySelectorAll(marker).forEach(el=>el.removeAttribute(attr));
    };
}
