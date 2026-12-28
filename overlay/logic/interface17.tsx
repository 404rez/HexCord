// SPDX-License-Identifier: GPL-3.0-or-later
// Declarative adapters for the pinned projects credited in interface17.json.
// Original Vencord portions copyright 2024–2026 Vendicated and contributors.
import { addContextMenuPatch, removeContextMenuPatch } from "@api/ContextMenu";
import { ChannelStore, FluxDispatcher, Menu, MessageActions, React, RTCConnectionStore, SelectedChannelStore, TypingStore } from "@webpack/common";

function css(value:string) {
    const node=document.createElement("style");
    node.textContent=value;
    document.head.append(node);
    return node;
}

function read(source:string,pattern:RegExp) {
    const result=source.match(pattern)?.[1];
    if(!result)throw Error("Incompatible source data");
    return result;
}

function palette(source:string) {
    if(document.querySelector("style[data-hc-palette]"))throw Error("Disable the current community palette before enabling another");
    const data=JSON.parse(source);
    const colors=data.semanticColors??data.theme_color_map;
    const map:Record<string,string>={
        BACKGROUND_PRIMARY:"background-primary background-base-low background-surface-low",
        BACKGROUND_SECONDARY:"background-secondary background-base-lower background-surface-high card-background-default",
        BACKGROUND_TERTIARY:"background-tertiary background-base-lowest",
        BACKGROUND_FLOATING:"background-floating background-surface-highest",
        TEXT_NORMAL:"text-normal text-default",TEXT_MUTED:"text-muted",TEXT_LINK:"text-link",
        HEADER_PRIMARY:"header-primary text-strong",HEADER_SECONDARY:"header-secondary",
        INTERACTIVE_NORMAL:"interactive-normal",INTERACTIVE_HOVER:"interactive-hover",
        CHANNELTEXTAREA_BACKGROUND:"channeltextarea-background",CHANNELS_DEFAULT:"channels-default"
    };
    const declarations:string[]=[];
    for(const [key,names] of Object.entries(map)){
        const value=colors?.[key]?.[0];
        if(typeof value!=="string"||!/^#[0-9a-f]{6}$/i.test(value))continue;
        for(const name of names.split(" "))declarations.push("--"+name+":"+value+"!important");
    }
    if(declarations.length<5)throw Error("Missing dark-mode colors");
    const style=css(".theme-dark,.theme-darker,.theme-midnight{"+declarations.join(";")+"}");
    style.dataset.hcPalette="true";
    return ()=>style.remove();
}

function visibility(source:string,folders:boolean) {
    const prefix=folders?read(source,/data-list-item-id="(guildsnav___)/):read(source,/"(gdm-context)"/);
    const menu=folders?"guild-context":prefix;
    const hidden=new Set<string>();
    const style=css("");
    function update() {
        style.textContent=Array.from(hidden,id=>folders?
            '[class*="folderGroup"]:has([data-list-item-id="'+prefix+id+'"]) > [class*="listItem"]:first-child > [class*="wrapper_"]{display:none!important}':
            '[class*="privateChannels_"] [class*="channel_"]:has(a[href="/channels/@me/'+id+'"]){display:none!important}').join("\n");
    }
    const patch:Parameters<typeof addContextMenuPatch>[1]=(children,props)=>{
        const id=String(folders?props?.folderId:props?.channel?.id);
        if(!/^\d+$/.test(id)||(!folders&&props?.channel?.type!==3))return;
        const title=folders?(hidden.has(id)?"Show folder unread indicator":"Hide folder unread indicator"):
            (hidden.has(id)?"Show group DM":"Hide until next message");
        children.push(<Menu.MenuItem id={"hc-visibility-"+menu} label={title} action={()=>{
            if(hidden.has(id))hidden.delete(id);else hidden.add(id);
            update();
        }}/>);
    };
    const reset=()=>{hidden.clear();update();};
    function message(event:{message?:{channel_id?:string}}){
        if(hidden.delete(event.message?.channel_id??""))update();
    }
    addContextMenuPatch(menu,patch);
    FluxDispatcher.subscribe("LOGOUT",reset);
    if(!folders)FluxDispatcher.subscribe("MESSAGE_CREATE",message);
    return ()=>{
        removeContextMenuPatch(menu,patch);
        FluxDispatcher.unsubscribe("LOGOUT",reset);
        if(!folders)FluxDispatcher.unsubscribe("MESSAGE_CREATE",message);
        style.remove();
    };
}

function scrollButton(source:string){
    const title=read(source,/tooltip="([^"]+)"/);
    const button=document.createElement("button");
    button.type="button";
    button.setAttribute("aria-label",title);
    button.title=title;
    button.textContent="↑";
    button.style.cssText="background:none;border:0;color:var(--interactive-normal);font-size:21px;cursor:pointer;width:28px;height:28px";
    button.onclick=()=>{
        const channelId=SelectedChannelStore.getChannelId();
        if(channelId&&!ChannelStore.getChannel(channelId)?.isForumChannel?.())
            MessageActions.jumpToMessage({channelId,messageId:channelId,flash:false});
    };
    let frame=0;
    function sync(){
        frame=0;
        const toolbar=document.querySelector('[class*="chat_"] [class*="title_"] [class*="toolbar_"], [class*="chat_"] header [role="toolbar"]');
        if(!toolbar||!document.querySelector('[data-list-id="chat-messages"],[class*="messagesWrapper_"]'))button.remove();
        else if(button.parentElement!==toolbar)toolbar.prepend(button);
    }
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(sync);};
    const watcher=new MutationObserver(()=>{
        if(!button.isConnected&&SelectedChannelStore.getChannelId())schedule();
    });
    watcher.observe(document.body,{childList:true,subtree:true});
    SelectedChannelStore.addChangeListener(schedule);
    sync();
    return ()=>{watcher.disconnect();SelectedChannelStore.removeChangeListener(schedule);cancelAnimationFrame(frame);button.remove();};
}

function meter(source:string,typing:boolean){
    const target=typing?read(source,/TYPING_SELECTOR = "([^"]+)"/):'[class*="rtcConnectionStatus_"],[class*="rtcConnectionQuality_"]';
    const colors=typing?[]:source.match(/#[\da-f]{6}/gi)??[];
    const thresholds=Array.from(source.matchAll(/ping < (\d+)/g),m=>Number(m[1]));
    const badge=document.createElement("span");
    badge.style.cssText="margin-inline-start:6px;font-size:12px;font-variant-numeric:tabular-nums";
    const times=new Map<string,number>();
    let channel:string|undefined;
    function tick(){
        if(typing){
            const id=SelectedChannelStore.getChannelId();
            if(channel!==id)times.clear();
            channel=id;
            const users=new Set(id?Object.keys(TypingStore.getTypingUsers(id)??{}):[]);
            const now=Date.now();
            for(const key of times.keys())if(!users.has(key))times.delete(key);
            for(const key of users)if(!times.has(key))times.set(key,now);
            if(!times.size){badge.remove();return;}
            const seconds=Math.floor((now-Math.min(...times.values()))/1000);
            badge.textContent=(seconds>=60?Math.floor(seconds/60)+"m ":"")+seconds%60+"s";
        }else{
            const ping=RTCConnectionStore.isConnected()?RTCConnectionStore.getLastPing():null;
            if(!ping||ping<0){badge.remove();return;}
            badge.textContent=ping+" ms";
            badge.style.color=colors[ping<thresholds[0]?0:ping<thresholds[1]?1:2]??"inherit";
        }
        const el=document.querySelector(target);
        if(el&&badge.parentElement!==el)el.append(badge);
        if(!el)badge.remove();
    }
    tick();
    const timer=setInterval(tick,1000);
    return ()=>{clearInterval(timer);times.clear();badge.remove();};
}

function videoLoop(source:string) {
    const tag=read(source,/getElementsByTagName\("(video)"\)/);
    const owned=new Set<HTMLVideoElement>();
    function hover(e:MouseEvent){
        const node=e.target;
        if(!(node instanceof HTMLVideoElement)||!node.matches(tag)||node.srcObject||node.loop||
           !node.closest('[id^="chat-messages-"],[class*="messageAttachment"],[class*="mediaViewer"]'))return;
        node.loop=true;
        owned.add(node);
    }
    const release=(node:HTMLVideoElement)=>{node.loop=false;owned.delete(node);};
    const watch=new MutationObserver(()=>{
        for(const node of owned)if(!node.isConnected||node.srcObject)release(node);
    });
    watch.observe(document.body,{childList:true,subtree:true});
    document.addEventListener("mouseover",hover,true);
    return ()=>{document.removeEventListener("mouseover",hover,true);watch.disconnect();owned.forEach(release);};
}

function capitalize(source:string) {
    const link=read(source,/matches\?\.\('(a\[href\^="\/channels\/"\])'\)/);
    const selector=link+' [class*="linkTop"] [class*="name"]';
    const attribute="data-hc-channel-display";
    const style=css("["+attribute+"]{font-size:0!important}["+attribute+"]::before{content:attr("+attribute+");font-size:1rem}");
    function apply(node:Element){
        const name=node.textContent?.trim();
        if(!name||node.childElementCount||node.closest('[href^="/channels/@me/"]')||!node.matches(selector)){
            node.removeAttribute(attribute);
            return;
        }
        node.setAttribute(attribute,name.replace(/[_-]+/g," ").replace(/\s+/g," ").replace(/\b\w/g,c=>c.toUpperCase()));
    }
    const watcher=new MutationObserver(changes=>{
        for(const change of changes){
            const target=change.target instanceof Element?change.target:change.target.parentElement;
            if(target?.matches(selector+",["+attribute+"]"))apply(target);
            for(const node of change.addedNodes)if(node instanceof Element){
                if(node.matches(selector))apply(node);
                node.querySelectorAll(selector).forEach(apply);
            }
        }
    });
    document.querySelectorAll(selector).forEach(apply);
    watcher.observe(document.body,{subtree:true,childList:true,characterData:true});
    return ()=>{watcher.disconnect();style.remove();document.querySelectorAll("["+attribute+"]").forEach(el=>el.removeAttribute(attribute));};
}

export function activateInterface(name:string,source:string,kind:string){
    if(name==="CapitalizeChannels")return capitalize(source);
    if(name==="LoopVideo")return videoLoop(source);
    if(kind==="Palette")return palette(source);
    if(name==="HideGroupDMs"||name==="QuietFolders")return visibility(source,name==="QuietFolders");
    if(name==="ScrollToTop")return scrollButton(source);
    if(name==="ShowPing"||name==="TypingDuration")return meter(source,name==="TypingDuration");
    if(name==="DisableMiddlePaste"){
        const middle=Number(read(source,/button === (\d)/));
        function prevent(e:MouseEvent){
            if(e.button===middle&&e.target instanceof Element&&e.target.closest("input,textarea,[contenteditable=true]"))e.preventDefault();
        }
        window.addEventListener("mouseup",prevent,true);
        return ()=>window.removeEventListener("mouseup",prevent,true);
    }
    if(name==="HideDMSidebar"){
        const rule=read(source,/(\[class\*="privateChannels_"\] \{ display: none !important; \})/);
        const node=css("");
        function toggle(e:KeyboardEvent){
            if(!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey||e.repeat||e.key.toLowerCase()!=="b"||
               (e.target instanceof Element&&e.target.closest("input,textarea,[contenteditable=true]")))return;
            e.preventDefault();
            node.textContent=node.textContent?"":rule;
        }
        document.addEventListener("keydown",toggle,true);
        return ()=>{document.removeEventListener("keydown",toggle,true);node.remove();};
    }
    let value:string;
    if(name==="NoDMCloseButtons"){
        const prefix=read(source,/closeButtonSelector = '\.(closeButton_)/);
        value='[class*="privateChannels_"] [class*="'+prefix+'"]{display:none!important}';
    }else if(name==="HideAkaBadge")value=read(source,/const CSS = \x60([^\x60]+)\x60/);
    else throw Error("Unsupported interface package");
    const node=css(value);
    return ()=>node.remove();
}
