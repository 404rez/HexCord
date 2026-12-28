// SPDX-License-Identifier: GPL-3.0-or-later
// Local port of 7291/LarpTools, revision 67e9690b. Badge catalog and tier logic
// Copyright (c) 2026 Vendicated and contributors. See LARP.md.
import "./larp.css";
import { addProfileBadge, removeProfileBadge, type ProfileBadge } from "@api/Badges";
import { get, set } from "@api/DataStore";
import type { IconProps } from "@utils/types";
import ErrorBoundary from "@components/ErrorBoundary";
import { findByProps, findCssClasses, findModuleId, wreq, findStoreLazy } from "@webpack";
import { createRoot, React, Tooltip, UserStore, NavigationRouter } from "@webpack/common";
import { tabIcons, type TabIcon } from "./tabIcons";
import catalog from "./larpBadges.json";

// Starter is a directory-only design provided by the current Discord client.
const badges={...catalog,nitro_0:{label:"Nitro · Starter",group:"Nitro",get icon(){
    return starterArt()?.simple_icon_url??catalog.nitro_1.icon;
}}};
type Badge = keyof typeof badges;
const badgeKeys = Object.keys(catalog) as Badge[];
const extras = badgeKeys.filter(k => !/^(nitro|boost)_\d+$/.test(k));
const tiers = { nitro: [1,3,6,12,24,36,60,72], boost: [1,2,3,6,9,12,15,18,24] };
const groups=["Profile","Account Age","Gifting","Game Time","Game Variety","Streaming"];
type Config = {
    enabled:boolean; tabName:string; tabIcon:TabIcon; alias:string; username:string; tagline:string; pronouns:string;

    nitro:number; boost:number; badges:Badge[]; order:Badge[]; hidden:Badge[]; dates:Partial<Record<Badge,number>>; totals:Partial<Record<Badge,number>>;
};
function initial():Config {
    return {enabled:false,tabName:"",tabIcon:"mask",alias:"",username:"",tagline:"",pronouns:"",nitro:0,boost:0,badges:[],order:[],hidden:[],dates:{},totals:{}};
}
function normalize(raw:unknown,existingAccount?:string):Config {
    const p=initial();
    if (!raw || typeof raw!=="object") return p;
    const data=raw as Config & {looks?:Config[];slot?:number};
    const x=data.looks?.[data.slot??0]??data;
    p.enabled=data.enabled===true;
    if (typeof x.tabIcon==="string" && Object.hasOwn(tabIcons,x.tabIcon)) p.tabIcon=x.tabIcon;
    if (typeof x.tabName==="string")
        p.tabName=x.tabName.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,"").trim().slice(0,24);
    for (const k of ["alias","tagline","pronouns"] as const) {
        if (typeof x[k]==="string") p[k]=x[k].trim().slice(0,k==="tagline"?96:32);
    }
    if (typeof x.username==="string") p.username=x.username.trim().replace(/^@+/, "").trim().slice(0,32);
    for (const k of ["nitro","boost"] as const)
        if (Number.isInteger(x[k]) && x[k]>=0 && x[k]<=tiers[k].length) p[k]=x[k];
    if (Array.isArray(x.badges)) {
        const aliases=new Map<string,Badge>([
            ["legacy_original_partner","partner"],["legacy_original_moderator","certified_mod"],
            ["legacy_certified_moderator","certified_mod"],["legacy_early_supporter_original","early_supporter"],
            ["legacy_king_of_the_hill_balance","balance"],["profile_golden_hypesquad_balance","balance"]
        ]);
        p.badges=[...new Set(x.badges.map(k=>aliases.get(k)??k).filter(k=>extras.includes(k)))];
    }
    const choices=icons(p);
    if(Array.isArray(x.order))p.order=[...new Set(x.order.filter(k=>choices.includes(k)))];
    if(Array.isArray(x.hidden))p.hidden=[...new Set(x.hidden.filter(k=>choices.includes(k)))].slice(0,Math.max(0,choices.length-1));
    // Retain earlier tier totals while the badge remains selected.
    for(const id of badgeKeys) {
        const selected=choices.includes(id);
        if(!selected&&(!x.totals?.[id]||!choices.some(k=>family(k)===family(id))))continue;
        const stamp=x.dates?.[id];
        if(typeof stamp==="number"&&stamp>0&&stamp<=Date.now())p.dates[id]=stamp;
        else if(!existingAccount&&selected)p.dates[id]=Date.now();
        const range=tierRange(id);
        if(!range)continue;
        const saved=x.totals?.[id];
        if(typeof saved==="number" && Number.isSafeInteger(saved) && saved>=range.min && saved<range.end) {
            p.totals[id]=saved;
            continue;
        }
        // Give older selections a stable value without writing over the account on load.
        let sample:number;
        if(existingAccount) {
            let hash=2166136261;
            for(const ch of existingAccount+":"+id)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
            sample=(hash>>>0)/4294967296;
        } else sample=Math.random();
        p.totals[id]=range.min+Math.floor(sample*(range.end-range.min));
    }
    return p;
}

function icons(p:Config):Badge[] {
    const selected=[...p.badges];
    if (p.boost) selected.unshift(("boost_"+p.boost) as Badge);
    if (p.nitro) selected.unshift(("nitro_"+p.nitro) as Badge);
    return [...new Set([...p.order.filter(k=>selected.includes(k)),...selected])];
}
// The directory changes artwork only. Tier IDs remain the keys for progress and dates.
function label(key:Badge) {
    if(key==="nitro_0")return badges[key].label;
    return badges[key].label+(/^nitro_\d+$/.test(key)?" · "+tiers.nitro[Number(key.slice(6))-1]+ (key==="nitro_1"?" month":" months"):"");
}
function BadgeImage({id}:{id:Badge}) {
    return <img className="hl-icon" src={badges[id].icon} alt={label(id)} title={label(id)} />;
}
const key=(id:string)=>"hexcord.larp.v1."+id;
const account=()=>UserStore.getCurrentUser()?.id??"";
type Snapshot={ id:string; config:Config; loading:boolean; error:string };
let state:Snapshot={id:"",config:initial(),loading:true,error:""};
const listeners=new Set<()=>void>();
const subscribe=(fn:()=>void)=>{listeners.add(fn);return ()=>{listeners.delete(fn);};};
const snapshot=()=>state;
export function larpTitle() {
    return state.config.tabName || "Larp";
}
// Canary caches these labels until the next navigation. Keep its existing text nodes
// and event handlers intact. Title callbacks must stay hook-free across panel switches.
function refreshSettingsTitle(previous:string) {
    const next=larpTitle();
    if (previous===next) return;
    const link=document.querySelector('[data-list-item-id="settings-sidebar___hexcord_larp_panel"]');
    if (!link) return;
    function update(node:Element) {
        const text=node.firstChild;
        if (text?.nodeType===Node.TEXT_NODE && text.nodeValue===previous) text.nodeValue=next;
    }
    link.querySelectorAll("div").forEach(update);
    if (link.getAttribute("aria-current")==="page")
        link.closest('[role="dialog"]')?.querySelectorAll('[class*="breadcrumbText_"], [class*="hiddenVisually_"] h1').forEach(update);
}
// Only a saved selection can start a reveal. Browsing artwork never earns a tier.
const pendingReveals=new Map<Badge,Badge|undefined>();
function publish(next:Snapshot,keepViewer=false) {
    if(next.id!==state.id||!next.config.enabled||state.loading)pendingReveals.clear();
    else if(!keepViewer){
        const before=icons(state.config);
        const after=icons(next.config);
        for(const id of pendingReveals.keys())if(!after.includes(id))pendingReveals.delete(id);
        for(const id of after)if(!before.includes(id)){
            const prior=family(id)==="Profile"?undefined:before.find(k=>family(k)===family(id));
            const upgrade=prior&&(tierRange(prior)?.min??0)<(tierRange(id)?.min??0);
            if(!prior||upgrade)pendingReveals.set(id,prior);
        }
    }
    const previousTitle=larpTitle();
    state=next;
    refreshSettingsTitle(previousTitle);
    listeners.forEach(fn=>fn());
    syncPresentation(keepViewer);
}
let revision=0;
let running=false;
async function loadAccount(force=false) {
    const id=account();
    if (!running || (!force && state.id===id)) return;
    const token=++revision;
    publish({id,config:initial(),loading:!!id,error:""});
    if (!id) return;
    try {
        const config=normalize(await get(key(id)),id);
        if (running && token===revision && id===account()) publish({id,config,loading:false,error:""});
    } catch {
        if (running && token===revision) publish({id,config:initial(),loading:false,error:"Could not read your settings."});
    }
}
const changed=()=>{void loadAccount();};
function active(id:string) {
    return id && state.id===id && state.config.enabled && account()===id ? state.config : null;
}
const provider:ProfileBadge={
    id:"hexcord-larp",
    getBadges({userId}) {
        const p=active(userId);
        if (!p) return [];
        return icons(p).map(k=>{
            const entry=directoryEntry(k);
            const shown=k;
            const art=resolveArt(entry,shown);
            const earned=resolveArt(entry,k);
            const date=earned?.key?entry?.tier_obtained_at?.[earned.key]:entry?.obtained_at;
            return {
            id:"hexcord-larp-"+k, name:badges[shown].label, iconSrc:badges[shown].icon,
            description:label(shown), infoLabel:entry?.name??family(k), detail:directoryText(k),
            largeIconSrc:art?.complex_icon_static_url,rarity:art?.rarity,
            obtainedAt:date??(p.dates[k]?new Date(p.dates[k]!).toISOString():undefined),
            props:{"data-hl-icon":k} as React.HTMLProps<HTMLImageElement>
        };});
    }
};
// Only project overrides onto fresh presentation objects for the signed-in account.
// The Discord author, user record and profile store are left intact.
type MessageProps = {
    message?:{author?:{id:string};webhookId?:string};userOverride?:{id:string};
    author?:{nick?:string;colorString?:string|null};
};
export function useLarpName(props:MessageProps) {
    const id=props?.userOverride?.id??props?.message?.author?.id;
    const p=React.useSyncExternalStore(subscribe,()=>id?active(id):null);
    if(!p?.alias || !props.author || props.message?.webhookId)return props;
    return {...props,author:{...props.author,nick:p.alias}};
}
export function larpUser(user?:{id:string; username:string; globalName?:string|null}) {
    const p=user && active(user.id);
    if(!user || !p || (!p.username && !p.alias)) return user;
    const fields=Object.getOwnPropertyDescriptors(user) as PropertyDescriptorMap;
    // Preserve the original display name fallback when only the handle changes.
    fields.globalName={value:p.alias || user.globalName || user.username,enumerable:true};
    if(p.username) fields.username={value:p.username,enumerable:true};
    return Object.create(Object.getPrototypeOf(user),fields);
}
export function expandLarpBadges() {
    return running && !!active(state.id) && icons(state.config).length>0;
}
export function larpProfile(original:{userId:string}|null) {
    const p=original&&active(original.userId);
    if(!p || !original || (!p.tagline&&!p.pronouns))return original;
    const descriptors=Object.getOwnPropertyDescriptors(original) as PropertyDescriptorMap;
    if(p.tagline)descriptors.bio={value:p.tagline,enumerable:true};
    if(p.pronouns)descriptors.pronouns={value:p.pronouns,enumerable:true};
    return Object.create(Object.getPrototypeOf(original),descriptors);
}
function family(id:Badge) {
    return id.startsWith("boost_")?"Server boost":id.startsWith("nitro_")?"Nitro":badges[id].group;
}
const descriptions:Record<string,string>={
    staff:"Discord staff member.", partner:"Owner of a partnered Discord server.",
    certified_mod:"Alumni of Discord’s moderator program.", verified_dev:"Early developer of a verified Discord bot.",
    hypesquad_events:"Represented Discord at community events.",early_supporter:"Supported Discord with an early Nitro subscription.",
    legacy_username:"Commemorates a username from before Discord switched to unique handles.",
    profile_last_meadow:"Played Last Meadow Online during Discord’s limited event.",
    quest_completed:"Completed a Discord Quest.",quest_orb:"Collected Discord Orbs through Quests.",
    bug_hunter_1:"Recognized for helping Discord find bugs.",bug_hunter_2:"Gold recognition for Discord bug hunters.",
    Streaming:"Time spent streaming to others on Discord.", "Game Time":"Time spent playing games on Discord.",
    "Game Variety":"Different games played on Discord.",Gifting:"Nitro gifts sent to others.",
    "Account Age":"Time since joining Discord.",Nitro:"Consecutive months subscribed to Nitro.",
    "Server boost":"Consecutive months boosting a server."
};
function explain(id:Badge) {
    return descriptions[id]??descriptions[family(id)]??"Member of "+label(id)+".";
}
// Exclusive limits for final tiers, which have no next milestone.
const finalLimits:Record<string,number>={
    Streaming:10000,"Game Time":10000,"Game Variety":200,Gifting:40,
    "Account Age":12,Nitro:97,"Server boost":49
};
function tierRange(id:Badge) {
    const group=family(id);
    if(group==="Profile")return null;
    const levels=badgeKeys.filter(k=>family(k)===group);
    const next=levels[levels.indexOf(id)+1];
    const threshold=(k:Badge)=>Number.parseInt(milestone(k).replaceAll(",",""),10);
    const min=threshold(id);
    const end=next?threshold(next):finalLimits[group];
    const unit=milestone(id).split(" ").pop()!.replace(/s$/,"");
    return {min,end,next,unit};
}
function totalText(id:Badge) {
    const range=tierRange(id);
    if(!range)return "";
    const n=state.config.totals[id]??range.min;
    return n.toLocaleString("en-US")+" "+range.unit+(n===1?"":"s");
}
function directoryText(id:Badge) {
    const group=family(id);
    if(group==="Profile")return explain(id);
    const levels=badgeKeys.filter(k=>family(k)===group);
    const i=levels.indexOf(id);
    const next=levels[i+1];
    return explain(id)+" Tier "+(i+1)+" of "+levels.length+" · "+totalText(id)+
        (next?". Next tier at "+milestone(next)+".":". Highest tier.");
}
function milestone(id:Badge) {
    if(id.startsWith("boost_"))return label(id).split("(")[1].replace(")","");
    return label(id).split(" · ").at(-1)!;
}
function tierName(id:Badge) {
    if(id.startsWith("nitro_"))return label(id).split(" · ")[1];
    if(id.startsWith("boost_"))return "Level "+id.slice(6);
    return label(id).split(" · ")[0];
}
type Artwork={
    key?:string;name?:string;rarity?:number;complex_icon_static_url?:string;
    complex_icon_animated_url?:string;simple_icon_url?:string;milestone_text?:string;
    requirements?:{threshold:number;unit:string}[];
};
type DirectoryEntry=Artwork & {
    tiers?:Artwork[];obtained_at?:string;owned?:boolean;current_tier?:string;next_tier?:string;
    description?:string;leveling_instructions?:string;info_label?:string;
    tier_obtained_at?:Record<string,string>;
};
const badgeDirectory=findStoreLazy("BadgeDirectoryStore") as unknown as {getBadges:(id:string)=>DirectoryEntry[];getUnreadBadges?:(id:string)=>DirectoryEntry[]};
function directoryEntry(id:Badge) {
    const names:Record<string,string>={partner:"Discord Partner",certified_mod:"Moderator Programme Alumni",quest_orb:"Orbs Apprentice"};
    const group=family(id);
    const name=group==="Profile"?names[id]??label(id):group==="Server boost"?"Server Boosting":group;
    try {return badgeDirectory.getBadges(account())?.find(b=>b.name===name);}
    catch {return undefined;}
}
function starterArt(entry=directoryEntry("nitro_1")){
    return entry?.tiers?.find(t=>t.name==="Starter"&&t.simple_icon_url?.startsWith("https://cdn.discordapp.com/"));
}
function resolveArt(entry:DirectoryEntry|undefined,id:Badge) {
    if(id==="nitro_0")return starterArt(entry);
    if(!entry?.tiers?.length)return entry;
    const min=tierRange(id)?.min;
    return entry.tiers.find(t=>t.name===tierName(id))??
        entry.tiers.find(t=>t.requirements?.[0]?.threshold===min)??
        entry.tiers[badgeKeys.filter(k=>family(k)===family(id)).indexOf(id)+(family(id)==="Nitro"?1:0)];
}
type HeroProps={badge:DirectoryEntry;size:"large"|"small";previousTierKey?:string;startDelay:number;onStart:(skipped:boolean)=>void};
let NativeHero:React.ComponentType<HeroProps>|null|undefined;
function getHero() {
    if(NativeHero!==undefined)return NativeHero;
    try {
        const moduleId=findModuleId("isPreviousTier:","previousTierKey:","--custom-badge-unlock-art");
        const exports=moduleId?wreq(moduleId):{};
        NativeHero=Object.values(exports).find(fn=>typeof fn==="function"&&fn.toString().includes("previousTierKey:")) as React.ComponentType<HeroProps>??null;
    } catch {NativeHero=null;}
    return NativeHero;
}
function BadgeArt({id,entry,art}:{id:Badge;entry?:DirectoryEntry;art?:Artwork}) {
    const Hero=entry&&getHero();
    const [started,start]=React.useState(false);
    const src=art?.complex_icon_static_url;
    const animated=art?.complex_icon_animated_url;
    const [mode,setMode]=React.useState<"auto"|"play"|"stop">("auto");
    const [automatic,setAutomatic]=React.useState(false);
    const playing=mode==="play"||(mode==="auto"&&automatic);
    const [failed,fail]=React.useState(false);
    const fallback=<img className="hl-icon" alt={label(id)}
        src={src?.startsWith("https://cdn.discordapp.com/assets/")?src:badges[id].icon}
        onError={e=>{if(e.currentTarget.src!==badges[id].icon)e.currentTarget.src=badges[id].icon;}}/>;
    const badge=entry&&art&&{...entry,...art,owned:true,current_tier:art.key};
    const still=!Hero||!badge||!src?fallback:<div className="hl-hero" role="img" aria-label={label(id)} data-started={started}>
        <ErrorBoundary fallback={()=>fallback}><Hero badge={badge} size="large" startDelay={0} onStart={()=>start(true)}/></ErrorBoundary>
    </div>;
    if(!animated?.startsWith("https://cdn.discordapp.com/assets/")||failed)return still;
    const action=playing?"Stop animation":"Play animation";
    return <button className="hl-play" title={action} aria-label={action}
        onLoadCapture={e=>{if(mode==="auto"&&e.target instanceof HTMLImageElement&&e.target.src===animated)setAutomatic(true);}}
        onClick={()=>setMode(playing?"stop":"play")}>
        {mode==="stop"?fallback:mode==="play"?<img className="hl-icon" src={animated} alt={label(id)} onError={()=>fail(true)}/>:still}
    </button>;
}
function earnedDate(entry:DirectoryEntry|undefined,art:Artwork|undefined,id:Badge) {
    const native=(art?.key?entry?.tier_obtained_at?.[art.key]:undefined)??
        (entry?.owned&&(!art?.key||art.key===entry.current_tier)?entry.obtained_at:undefined);
    const when=native??state.config.dates[id];
    if(!when)return "";
    const date=new Date(when);
    return Number.isFinite(date.getTime())?date.toLocaleDateString("en-GB",{day:"2-digit",month:"2-digit",year:"2-digit"}):"";
}
function replaceTier(p:Config,from:Badge,to:Badge) {
    const swap=(list:Badge[])=>list.filter(k=>k!==to).map(k=>k===from?to:k);
    const next={...p,order:swap(icons(p)),hidden:swap(p.hidden)};
    if(to.startsWith("nitro_"))next.nitro=Number(to.slice(6));
    else if(to.startsWith("boost_"))next.boost=Number(to.slice(6));
    else next.badges=swap(p.badges);
    return normalize(next);
}

function BadgeDetails({id,owned}:{id:Badge;owned:boolean}) {
    const group=family(id);
    const nitro=group==="Nitro";
    const levels=group==="Profile"?[]:badgeKeys.filter(k=>family(k)===group);
    if(nitro&&starterArt())levels.unshift("nitro_0");
    const range=tierRange(id);
    const value=owned?state.config.totals[id]??range?.min??0:0;
    const entry=directoryEntry(id);
    const art=resolveArt(entry,id);
    const rarity=art?.rarity && ["","","Rare","Epic","Legendary","Mythic"][art.rarity];
    const date=earnedDate(entry,resolveArt(entry,id),id);
    const suffix:Record<string,string>={Streaming:" streamed to others","Game Time":" of games played",
        "Game Variety":" played",Gifting:" sent",Nitro:" subscribed","Server boost":" boosting"};
    const age=group==="Account Age"&&owned;
    const months=age?Math.max(0,Math.min(11,Math.floor((Date.now()-(state.config.dates[id]??Date.now()))/2629800000))):0;
    const info=nitro&&owned?tipProps(id).body:age?totalText(id)+(months?", "+months+" month"+(months===1?"":"s"):""):range?totalText(id)+(suffix[group]??""):entry?.info_label;
    const next=range && (owned?range.next:id);
    const target=next?tierRange(next)?.min:undefined;
    const remaining=age?12-months:(target??0)-value;
    const unit=(age?"month":range?.unit)+(remaining===1?"":"s");
    const instructions=group==="Account Age"?"Keep an active Discord account to level up this badge. Time will do the rest.":nitro?"Stay subscribed to Nitro to level up this badge.":
        entry?.leveling_instructions||entry?.description||(group==="Streaming"?"Stream to others on Discord to level up this badge.":group==="Game Time"?"Play detectable PC games with Discord open to level up this badge.":explain(id));
    return <section className="hl-detail" data-nitro={nitro} data-age={group==="Account Age"}>
        <BadgeArt key={id} id={id} entry={entry} art={art}/>
        {!nitro&&<small>{entry?.name??group}</small>}<strong key={"heading-"+id}>{nitro?"Nitro ":""}{tierName(id)}</strong>
        <small>{owned?
            (info?info+" · ":"")+"Unlocked"+(date?" "+date:""):"Available to unlock"}
            {rarity&&<span className="hl-rarity" data-rank={art?.rarity}>{rarity}</span>}</small>
        <div className="hl-card">
            {range&&<>
                <b>Your progress</b>
                <div className="hl-progress"><BadgeImage id={id}/><div>
                    <b>{next?remaining.toLocaleString("en-US")+" more "+unit:"Highest tier"}</b>
                    <progress value={age&&target?months:target?(owned?value-range.min:0):1} max={age&&target?12:target?(owned?target-range.min:target):1} aria-label="Tier progress"/>
                </div>{next&&<BadgeImage id={next}/>}</div>
            </>}
            <div className="hl-instructions"><p>{instructions}</p>
                {nitro&&<button onClick={()=>{closeViewer?.();NavigationRouter.transitionTo("/store");}}>Nitro Home</button>}
            </div>
            {range&&<div className="hl-levels">{levels.map((k,i)=>{
                const locked=!owned||i>levels.indexOf(id);
                return <div key={k} className="hl-level" data-future={locked}>
                    <BadgeImage id={k}/><b>{tierName(k)}</b>
                    <small>{locked&&<svg aria-hidden="true" viewBox="0 0 12 14" width="8" height="9" fill="currentColor">
                        <path fillRule="evenodd" d="M2 6V4a4 4 0 0 1 8 0v2h1v7H1V6zm2 0h4V4a2 2 0 0 0-4 0z"/>
                    </svg>}{k==="nitro_0"?"":milestone(k)}</small>
                </div>;
            })}</div>}
        </div>
    </section>;
}
type MenuGlyph=React.ComponentType<{size:string;color:string}>;
function menuResources(){
    return {
        classes:findCssClasses("menu","item","labelContainer","colorDefault","groupLabel","iconContainerLeft","focused"),
        info:findByProps("CircleInformationIcon")?.CircleInformationIcon as MenuGlyph|undefined,
        show:findByProps("EyeIcon")?.EyeIcon as MenuGlyph|undefined,
        hide:findByProps("EyeSlashIcon")?.EyeSlashIcon as MenuGlyph|undefined
    };
}
type BadgeMenuTarget={id:Badge;button:HTMLButtonElement;x:number;y:number};
function BadgeActions({target,hidden,details,toggle,dismiss}:{target:BadgeMenuTarget;hidden:boolean;details:()=>void;toggle:()=>void;dismiss:()=>void}){
    const ref=React.useRef<HTMLDivElement>(null);
    const [focused,focus]=React.useState(-1);
    const {classes:css,info:Info,show,hide}=React.useMemo(menuResources,[]);
    const Eye=hidden?show:hide;
    const item=(index:number)=>({
        className:css?[css.item,css.labelContainer,css.colorDefault,focused===index?css.focused:""].join(" "):"",
        onMouseEnter:()=>focus(index),
        onMouseLeave:()=>focus(-1),
        onFocus:(event:React.FocusEvent<HTMLButtonElement>)=>{if(event.currentTarget.matches(":focus-visible"))focus(index);}
    });
    const group=family(target.id);
    const title=directoryEntry(target.id)?.name??(group==="Profile"?label(target.id):group);
    React.useLayoutEffect(()=>{
        const menu=ref.current!;
        menu.setAttribute("popover","manual");
        menu.showPopover();
        const {x,y}=target;
        menu.style.left=Math.max(8,x+menu.offsetWidth>innerWidth-8?x-menu.offsetWidth:x)+"px";
        menu.style.top=Math.max(8,Math.min(y,innerHeight-menu.offsetHeight-8))+"px";
        menu.querySelector("button")?.focus({preventScroll:true});
        const outside=(event:Event)=>{
            if(!menu.contains(event.target as Node)){
                event.preventDefault();
                event.stopPropagation();
                dismiss();
            }
        };
        const escape=(event:KeyboardEvent)=>{
            if(event.key==="Escape"||event.key==="Tab"){
                event.stopPropagation();event.preventDefault();dismiss();
            }
        };
        document.addEventListener("click",outside,true);
        document.addEventListener("keydown",escape,true);
        window.addEventListener("resize",dismiss);
        return ()=>{
            document.removeEventListener("click",outside,true);
            document.removeEventListener("keydown",escape,true);
            window.removeEventListener("resize",dismiss);
            if(menu.matches(":popover-open"))menu.hidePopover();
        };
    },[target]);
    return <div ref={ref} role="menu" className={"hl-actions "+(css?.menu??"")} aria-label={title} onContextMenu={e=>e.preventDefault()}
        onKeyDown={e=>{
            if(!["ArrowUp","ArrowDown","Home","End"].includes(e.key))return;
            e.preventDefault();
            const buttons=e.currentTarget.querySelectorAll("button");
            buttons[e.key==="Home"?0:e.key==="End"?1:document.activeElement===buttons[0]?1:0].focus();
        }}>
        <div className={css?.groupLabel}>{title}</div>
        <button {...item(0)} role="menuitem" onClick={details}>
            {Info?<Info size="refresh_sm" color="currentColor"/>:
            <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22m0 4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3m-2 5h4l-1 6h1v2h-4l1-6h-1z"/></svg>}
            View Badge Details
        </button>
        <button {...item(1)} role="menuitem" onClick={toggle}>
            {Eye?<Eye size="refresh_sm" color="currentColor"/>:
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M2 12Q12-4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/>
                {!hidden&&<path d="M3 21 21 3"/>}
            </svg>}{hidden?"Unhide Badge":"Hide Badge"}
        </button>
    </div>;
}
type TileStyles=Record<string,string>;
let MoreIcon:MenuGlyph|undefined;
let HideIcon:MenuGlyph|undefined;
let clientTiles:TileStyles|null|undefined;
function tileStyles(){
    if(clientTiles!==undefined)return clientTiles;
    try {
        HideIcon=findByProps("EyeSlashIcon")?.EyeSlashIcon;
        MoreIcon=findByProps("MoreHorizontalIcon")?.MoreHorizontalIcon;
        const id=findModuleId("BadgeCustomizationPopout","PROFILE_BADGES");
        const match=id&&String(wreq.m[id]).match(/=\w+\((\d+)\);let \w+="PROFILE_BADGES"/);
        if(match){
            const css=wreq(match[1]) as TileStyles;
            if(["fw","HV","yk","pC","jx","Gf","lv"].every(k=>typeof css[k]==="string"))return clientTiles=css;
        }
    } catch { /* Preview clients use the local tile styles. */ }
    return clientTiles=null;
}
// Draft edits update the profile immediately without persisting until the editor saves.
type BadgeDraft={owner:Snapshot;visible:Badge[]};
let badgeDraft:BadgeDraft|null=null;
const rowListeners=new Set<()=>void>();
function subscribeRow(listener:()=>void){
    rowListeners.add(listener);
    return ()=>{rowListeners.delete(listener);};
}
function previewRow(draft:BadgeDraft|null){
    badgeDraft=draft;
    rowListeners.forEach(listener=>listener());
}
function BadgeViewer({items:initialItems,first,close,anchor}:{anchor?:HTMLElement;items:Badge[];first:Badge;close:()=>void}) {
    const items=initialItems;
    const [selected,select]=React.useState(first);
    const [editing,edit]=React.useState(!!anchor);
    const [menu,setMenu]=React.useState<BadgeMenuTarget|null>(null);
    const [order,reorder]=React.useState(()=>[...items.filter(k=>!state.config.hidden.includes(k)),...items.filter(k=>state.config.hidden.includes(k))]);
    const dismiss=()=>{
        menu?.button.focus({preventScroll:true});
        setMenu(null);
    };
    const [hidden,hide]=React.useState(state.config.hidden);
    React.useLayoutEffect(()=>{
        if(!editing)return;
        const draft={owner:state,visible:order.filter(k=>!hidden.includes(k))};
        previewRow(draft);
        return ()=>{if(badgeDraft===draft)previewRow(null);};
    },[editing,order,hidden]);
    const [busy,lock]=React.useState(false);
    const [error,report]=React.useState("");
    const drag=React.useRef<Badge|null>(null);
    const [drop,setDrop]=React.useState<Badge|null>(null);
    const available=badgeKeys.filter(k=>family(k)==="Profile"?
        (k==="quest_completed"||k==="quest_orb")&&!items.includes(k):
        !items.some(i=>family(i)===family(k))&&badgeKeys.find(i=>family(i)===family(k))===k);
    const grid=React.useRef<HTMLDivElement>(null);
    const previous=React.useRef(new Map<Element,DOMRect>());
    React.useLayoutEffect(()=>{
        for(const [element,before] of previous.current){
            const after=element.getBoundingClientRect();
            const dx=before.x-after.x,dy=before.y-after.y;
            if(dx||dy)element.animate([{transform:"translate("+dx+"px,"+dy+"px)"},{transform:"none"}],{duration:180,easing:"ease-out"});
        }
        previous.current.clear();
    },[order]);
    function move(from:Badge,to:number) {
        if(grid.current&&!matchMedia("(prefers-reduced-motion: reduce)").matches)
            for(const el of grid.current.children)previous.current.set(el,el.getBoundingClientRect());
        if(anchor)to=Math.min(to,order.length-hidden.length-1);
        const list=order.slice();
        list.splice(list.indexOf(from),1);
        list.splice(to,0,from);
        reorder(list);
    }
    const panel=React.useRef<HTMLDivElement>(null);
    React.useLayoutEffect(()=>{
        if(!anchor||!panel.current)return;
        const dialog=panel.current.closest("dialog")!;
        if(document.activeElement===dialog)panel.current.focus({preventScroll:true});
        const place=()=>{
            if(!anchor.isConnected)return;
            const rect=(anchor.closest(".hl-local")??anchor).getBoundingClientRect();
            const profile=anchor.closest('[class*="userProfile"],[class*="profileBody"]')?.getBoundingClientRect();
            // Full profiles inset the username by 32px. Keep narrower popouts inside the profile.
            const x=profile&&profile.width>=dialog.offsetWidth
                ?profile.left+Math.min(32,profile.width-dialog.offsetWidth)
                :rect.left+rect.width/2-dialog.offsetWidth/2;
            const y=rect.bottom+8+dialog.offsetHeight<=innerHeight?rect.bottom+8:rect.top-dialog.offsetHeight-8;
            dialog.style.left=Math.max(8,Math.min(innerWidth-dialog.offsetWidth-8,x))+"px";
            dialog.style.top=Math.max(8,y)+"px";
        };
        const resize=new ResizeObserver(place);
        resize.observe(dialog);
        place();
        window.addEventListener("resize",place);
        dialog.onclick=e=>{if(e.target===dialog)void save();};
        return ()=>{resize.disconnect();window.removeEventListener("resize",place);};
    });
    async function save(view=false,detail?:Badge){
        const saved=state;
        if(busy||!active(saved.id))return;
        lock(true);
        try{
            const original=anchor?[...items.filter(k=>!saved.config.hidden.includes(k)),...items.filter(k=>saved.config.hidden.includes(k))]:items;
            if(anchor&&order.join()===original.join()&&hidden.join()===saved.config.hidden.join()){
                close();
                if(view)openViewer(items,detail??first);
                return;
            }
            const config={...saved.config,order,hidden};
            await set(key(saved.id),config);
            if(saved===state){
                close();
                publish({...saved,config});
                if(view)openViewer(order,detail??order.find(k=>!hidden.includes(k))??first);
            }
        }catch{report("Could not save changes. Try again.");lock(false);}
    }
    function toggleVisibility(k:Badge){
        const off=hidden.includes(k);
        if(!off&&hidden.length>=items.length-1){report("Keep one badge visible.");return;}
        report("");
        const next=off?hidden.filter(i=>i!==k):[...hidden,k];
        hide(next);
        if(anchor){
            const visible=order.filter(i=>!hidden.includes(i)&&i!==k);
            if(off)visible.push(k);
            reorder([...visible,...next]);
        }
    }
    function tile(k:Badge,index:number){
        const off=editing&&hidden.includes(k);
        const css=anchor?tileStyles():null;
        const activeMenu=menu?.id===k;
        const dragProps={
            draggable:editing&&(!anchor||!off),
            "data-hidden":off,"data-drop":drop===k,
            onDragStart:(e:React.DragEvent)=>{
                if(!editing||menu||(anchor&&off)){e.preventDefault();return;}
                drag.current=k;
                e.dataTransfer.effectAllowed="move";
                e.dataTransfer.setData("text/plain",label(k));
            },
            onDragEnd:()=>{drag.current=null;setDrop(null);},
            onDragOver:(e:React.DragEvent)=>{if(editing&&drag.current&&(!anchor||!off)){e.preventDefault();setDrop(k);}},
            onDrop:(e:React.DragEvent)=>{e.preventDefault();setDrop(null);if(editing&&drag.current&&(!anchor||!off))move(drag.current,index);}
        };
        function keys(e:React.KeyboardEvent){
            if(!editing||(anchor&&off))return;
            const columns=grid.current?getComputedStyle(grid.current).gridTemplateColumns.split(" ").length:4;
            const delta=({ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns} as Record<string,number>)[e.key];
            if(delta){e.preventDefault();move(k,Math.max(0,Math.min(order.length-1,index+delta)));}
        }
        const eye=off&&<svg className="hl-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M3 21 21 3M3 15l-2-3Q7 2 15 5M21 9l2 3Q17 22 9 19M9 12a3 3 0 0 1 3-3m3 3a3 3 0 0 1-3 3"/>
        </svg>;
        if(anchor){
            const name=label(k);
            const show=(e:React.MouseEvent)=>{
                e.preventDefault();e.stopPropagation();
                const button=e.currentTarget.closest(".hl-tile")!.querySelector("button")!;
                const rect=button.getBoundingClientRect();
                setMenu({id:k,button,x:e.clientX||rect.right-6,y:e.clientY||rect.top+12});
            };
            return <div key={k} className={"hl-tile "+(css?.fw??"")+(activeMenu?" "+(css?.HV??""):"")}
                {...dragProps} onContextMenu={show} data-menu={activeMenu}>
                <div className={css?.yk??"hl-tile-bg"}>
                    <img draggable={false} alt="" className={css?css.pC+(off?" "+css.jx:""):"hl-icon"} src={badges[k].icon}/>
                </div>
                {off&&css&&HideIcon?<div className={css.Gf} aria-hidden="true"><HideIcon size="refresh_sm" color="currentColor"/></div>:eye}
                <button type="button" disabled={busy} data-native-more={!!css} className={css?.lv??"hl-more"} aria-label={name} aria-haspopup="menu"
                    aria-expanded={activeMenu} onClick={show} onKeyDown={keys}>
                    {MoreIcon?<MoreIcon size="xs" color="currentColor"/>:
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                            <circle cx="2" cy="6" r="1"/><circle cx="6" cy="6" r="1"/><circle cx="10" cy="6" r="1"/>
                        </svg>}
                </button>
            </div>;
        }
        return <button key={k} disabled={busy} aria-label={label(k)} title={label(k)} aria-pressed={editing?!off:k===selected}
            {...dragProps} onKeyDown={keys} onClick={()=>editing?toggleVisibility(k):select(k)}>
            <BadgeImage id={k}/>{eye}</button>;
    }
    if(anchor)return <div className="hl-quick" ref={panel} tabIndex={-1}>
        <strong><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path fillRule="evenodd" d="M1 3h13a9 9 0 1 1-9 9h4a5 5 0 1 0 5-5H3zm2 6h11a3 3 0 1 1-3 3H5z"/></svg>Customise your badges</strong>
        <small>Drag to reorder and hide the ones that you don’t want others to see.</small>
        <div className="hl-quick-grid" ref={grid}>{order.map(tile)}</div>
        {error&&<small role="alert">{error}</small>}
        {menu&&<BadgeActions target={menu} hidden={hidden.includes(menu.id)} dismiss={dismiss}
            details={()=>{setMenu(null);void save(true,menu.id);}}
            toggle={()=>{toggleVisibility(menu.id);dismiss();}}/>}
        <button className="hl-all" disabled={busy} onClick={()=>void save(true)}>View Badges</button>
    </div>;
    return <div className="hl-view">
        <button className="hl-close" aria-label="Close" onClick={close}><svg width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="1.5"><path d="M3 3l12 12M15 3 3 15"/></svg></button>
        <div className="hl-side">
            <div className="hl-scroll">
                <strong>{editing?"Customise your badges":"Your badges"}</strong>
                <small>{editing?"Drag or use the arrow keys to reorder. Click to hide or show a badge.":"Browse your badges and discover new ones you can unlock."}</small>
                <div className="hl-tiles" ref={grid}>{order.map(tile)}</div>
                {!editing&&available.length>0&&<><b>Available to unlock</b><div className="hl-tiles">{available.map(tile)}</div></>}
                {error&&<small role="alert">{error}</small>}
            </div>
            <footer>{editing?<><button onClick={()=>{edit(false);hide(state.config.hidden);reorder(items);report("");}}>Cancel</button>
                <button disabled={busy} onClick={()=>void save()}>Save changes</button></>:<button disabled={busy} onClick={()=>edit(true)}>Customise Your Badges</button>}</footer>
        </div>
        <BadgeDetails key={selected} id={selected} owned={items.includes(selected)}/>
    </div>;
}

// Resolve the CSS module imported by the same profile row as BadgeMiniTooltip.
// Reject changed module shapes so another release can still use the local layout.
type RowStyle={row:string;badge:string;expand:string;pencil:string;overflowPencil:string;counter:string;countText:string;glyph:string;dot:string};
let PencilIcon:React.ComponentType<{size:string;color:string;className:string}>|undefined;
let cachedRow:RowStyle|null|undefined;
function rowStyle(){
    if(cachedRow!==undefined)return cachedRow;
    try {
        PencilIcon=findByProps("PencilIcon")?.PencilIcon;
        const id=findModuleId("BadgeMiniTooltip","shouldHideUnreadDot");
        const source=id?String(wreq.m[id]):"";
        const match=source.match(/(\w+)=\w+\((\d+)\);function \w+\(\w+\)\{let \w+,\{badges:\w+,overflowCount:/);
        if(match&&source.includes(match[1]+".kL")&&source.includes(match[1]+".qS")){
            const css=wreq(match[2]) as Record<string,string>;
            if(["kL","Yq","Tx","qS","gK","r9","Y5","IZ","Zm","v_","$O","lv","AX"].every(k=>typeof css[k]==="string")){
                cachedRow={row:[css.kL,css.Yq,css.Tx].join(" "),badge:css.qS,expand:css.gK,
                    pencil:[css.r9,css.Y5].join(" "),overflowPencil:[css.r9,css.v_].join(" "),
                    counter:[css.$O,css.lv].join(" "),countText:css.AX,glyph:css.IZ,dot:css.Zm};
                return cachedRow;
            }
        }
    } catch { /* The standalone preview has no client stylesheet. */ }
    return cachedRow=null;
}
function unreadBadges(){
    try {return badgeDirectory.getUnreadBadges?.(account())??[];}
    catch {return [];}
}
export function useLarpRow(props?:{displayProfile?:{userId?:string};userId?:string;badges?:{id?:string}[]}) {
    const id=props?.displayProfile?.userId??props?.userId;
    const local=props?.badges?.some(b=>String(b.id).startsWith("hexcord-larp-"));
    const p=React.useSyncExternalStore(subscribe,()=>active(id??(local?state.id:"")));
    if(!p)return null;
    const items=icons(p);
    return items.length?<LocalRow key={items.join(",")} items={items}/>:null;
}
let closeViewer:(()=>void)|undefined;
function openViewer(items:Badge[],first:Badge,anchor?:HTMLElement) {
    closeViewer?.();
    const dialog=document.createElement("dialog");
    dialog.className=anchor?"hl-directory hl-pop":"hl-directory";
    dialog.setAttribute("aria-label",anchor?"Customise your badges":"Your badges");
    // Keep the menu inside the profile's click boundary while the top layer handles clipping.
    const container=anchor?.closest(".hl-local")?.parentElement??document.body;
    container.append(dialog);
    const root=createRoot(dialog);
    let closed=false;
    function close(){
        if(closed)return;
        closed=true;
        if(dialog.open)dialog.close();
        root.unmount();
        dialog.remove();
        anchor?.setAttribute("aria-expanded","false");
        if(closeViewer===close)closeViewer=undefined;
    }
    closeViewer=close;
    if(anchor)anchor.setAttribute("aria-expanded","true");
    dialog.oncancel=e=>{e.preventDefault();close();};
    dialog.onclick=e=>{if(e.target===dialog)close();};
    dialog.onkeydown=e=>e.stopPropagation();
    root.render(<BadgeViewer anchor={anchor} items={items} first={first} close={close}/>);
    dialog.showModal();
}
type HintProps={id?:Badge;children:React.ReactElement<React.ButtonHTMLAttributes<HTMLButtonElement>>};
type Reveal={id:number;graphic:React.ReactNode;label:string;isStarted:boolean;timingStyle:Record<string,string>};
type MiniProps={
    unlock?:Reveal;onShow?:()=>void;
    title:string;eyebrow?:string;body:string;badgeImage:string;badgeName:string;
    variant:"nitro"|"default";isAnimated:boolean;children:HintProps["children"];
};
let mini:React.ComponentType<MiniProps>|undefined;
function miniTooltip(){
    if(mini)return mini;
    try {
        const moduleId=findModuleId("mini-premium-tooltip","isUnlockPending","badgeImage");
        if(moduleId)mini=Object.values(wreq(moduleId)).find(fn=>typeof fn==="function"&&
            fn.toString().includes("mini-premium-tooltip")) as React.ComponentType<MiniProps>|undefined;
    } catch { /* A client update can move the tooltip module. */ }
    return mini;
}
function tipProps(id:Badge){
    const shown=id;
    const entry=directoryEntry(id);
    const art=resolveArt(entry,shown);
    const group=family(id);
    const date=earnedDate(entry,resolveArt(entry,id),id);
    const nitro=group==="Nitro";
    const name=entry?.name??group;
    const level=art?.name??tierName(shown);
    const title=nitro?"Nitro "+level:group==="Profile"?entry?.name??level:level;
    const eyebrow=nitro||group==="Profile"?undefined:name;
    const since=nitro?"Subscriber since ":group==="Server boost"?"Boosting since ":"Unlocked ";
    const animated=matchMedia("(prefers-reduced-motion: reduce)").matches?undefined:art?.complex_icon_animated_url;
    const badgeImage=[animated,art?.complex_icon_static_url].find(url=>url?.startsWith("https://cdn.discordapp.com/assets/"))??badges[shown].icon;
    let subscriber="";
    if(nitro){
        const saved=state.config.dates[id];
        const months=state.config.totals[id]??tierRange(id)?.min??0;
        const start=new Date(saved??Date.now());
        const day=start.getDate();
        start.setDate(1);
        start.setMonth(start.getMonth()-months);
        start.setDate(Math.min(day,new Date(start.getFullYear(),start.getMonth()+1,0).getDate()));
        subscriber=entry?.owned&&entry.current_tier===resolveArt(entry,id)?.key&&entry.info_label
            ?entry.info_label:since+start.toLocaleDateString("en-GB",{day:"2-digit",month:"2-digit",year:"numeric"});
    }
    const body=subscriber?subscriber:group==="Profile"&&entry?.owned&&entry.info_label?entry.info_label:date?since+date:totalText(id)||explain(id);
    return {title,eyebrow,body,badgeImage,badgeName:eyebrow?eyebrow+" "+title:title,isAnimated:badgeImage===animated,variant:nitro?"nitro" as const:"default" as const};
}
function BadgeTip({id}:{id:Badge}){
    const data=tipProps(id);
    return <span className="hl-tip">
        <img className="hl-tip-art" alt="" src={data.badgeImage} onError={e=>{e.currentTarget.src=badges[id].icon;}}/>
        {data.eyebrow&&<small>{data.eyebrow}</small>}
        <strong data-nitro={data.variant==="nitro"}>{data.title}</strong>
        <small>{data.body}</small>
    </span>;
}
function NativeHint({id,children,Mini}:{id:Badge;children:HintProps["children"];Mini:React.ComponentType<MiniProps>}){
    const [reveal,setReveal]=React.useState<Reveal>();
    const begin=React.useCallback(()=>{
        if(!pendingReveals.has(id))return;
        const prior=pendingReveals.get(id);
        pendingReveals.delete(id);
        const entry=directoryEntry(id);
        const art=resolveArt(entry,id);
        const Hero=getHero();
        if(!Hero||!entry||!art?.complex_icon_static_url||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
        const previousTierKey=prior?resolveArt(entry,prior)?.key:undefined;
        const badge={...entry,...art,owned:true,current_tier:art.key};
        const started=(skipped:boolean)=>setReveal(current=>current&&({...current,isStarted:true,
            timingStyle:{"--custom-badge-unlock-reveal":skipped?"0ms":previousTierKey?"1250ms":"1000ms"}}));
        setReveal({id:Date.now(),label:previousTierKey?"Level up":"Unlocked",isStarted:false,timingStyle:{},
            graphic:<Hero badge={badge} previousTierKey={previousTierKey} size="small" startDelay={0} onStart={started}/>});
    },[id]);
    React.useEffect(()=>{
        if(!reveal)return;
        const timer=window.setTimeout(()=>setReveal(undefined),reveal.isStarted?1800:2500);
        return ()=>window.clearTimeout(timer);
    },[reveal]);
    return <Mini {...tipProps(id)} onShow={begin} unlock={reveal}>{children}</Mini>;
}
function RowHint({id,children}:HintProps){
    const Mini=id&&miniTooltip();
    const fallback=()=> <GenericHint id={id}>{children}</GenericHint>;
    if(!Mini||!id)return fallback();
    return <ErrorBoundary fallback={fallback}><NativeHint id={id} Mini={Mini}>{children}</NativeHint></ErrorBoundary>;
}
// Rows mounted outside Discord's React tree may lack a tooltip host.
function GenericHint({id,children}:HintProps) {
    const [target,track]=React.useState<HTMLButtonElement|null>(null);
    const marker=React.useRef<HTMLSpanElement|null>(null);
    const backup=React.useRef<HTMLSpanElement>(null);
    const content=id?<BadgeTip id={id}/>:"Customise your badges";
    const [fallback,show]=React.useState(false);
    React.useLayoutEffect(()=>{
        const tip=backup.current!;
        tip.setAttribute("popover","manual");
        if(!target)return;
        const timer=window.setTimeout(()=>{
            if(marker.current||!target.isConnected||(!target.matches(":hover")&&!target.matches(":focus-visible")))return;
            show(true);
        },300);
        const reset=()=>track(null);
        window.addEventListener("blur",reset);
        window.addEventListener("resize",reset);
        return ()=>{
            window.clearTimeout(timer);
            window.removeEventListener("blur",reset);
            window.removeEventListener("resize",reset);
            show(false);
        };
    },[target]);
    React.useLayoutEffect(()=>{
            if(!target||!fallback||marker.current)return;
            const tip=backup.current!;
            tip.showPopover();
            const r=target.getBoundingClientRect();
            const center=r.left+r.width/2;
            const left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,center-tip.offsetWidth/2));
            const below=r.top<tip.offsetHeight+10;
            tip.dataset.below=String(below);
            tip.style.left=left+"px";
            tip.style.top=(below?r.bottom+10:r.top-tip.offsetHeight-10)+"px";
            tip.style.setProperty("--arrow",(center-left)+"px");
            return ()=>{if(tip.matches(":popover-open"))tip.hidePopover();};
    },[fallback,target]);
    return <>
        <Tooltip text={<span ref={node=>{
            marker.current=node;
            if(node&&backup.current?.matches(":popover-open"))backup.current.hidePopover();
        }}>{content}</span>} hideOnClick>
            {props=>React.cloneElement(children,{
                ...props,"aria-label":children.props["aria-label"],
                onMouseEnter:e=>{track(e.currentTarget);props.onMouseEnter();},
                onMouseLeave:()=>{track(null);props.onMouseLeave();},
                onFocus:e=>{if(e.currentTarget.matches(":focus-visible"))track(e.currentTarget);props.onFocus();},
                onBlur:()=>{track(null);props.onBlur();},
                onClick:e=>{track(null);props.onClick();children.props.onClick?.(e);}
            })}
        </Tooltip>
        <span className="hl-backup" role="tooltip" ref={backup}>{fallback&&content}</span>
    </>;
}
function LocalRow({items}:{items:Badge[]}) {
    const draft=React.useSyncExternalStore(subscribeRow,()=>badgeDraft);
    const visible=draft?.owner===state?draft.visible:items.filter(k=>!state.config.hidden.includes(k));
    const style=rowStyle();
    const shown=visible.slice(0,6);
    const extra=visible.length-shown.length;
    function open(e:React.MouseEvent,id:Badge,edit=false) {
        e.stopPropagation();
        e.preventDefault();
        openViewer(items,id,edit?e.currentTarget as HTMLElement:undefined);
    }
    return <span className={style?"hl-local hl-client "+style.row+(!extra?" "+style.expand:""):"hl-local"} role="group" aria-label="Badges">
        {(unreadBadges().length>0||visible.some(k=>pendingReveals.has(k)))&&<span aria-hidden="true" className={style?.dot??"hl-unread"}/>}
        {shown.map(k=><RowHint key={k} id={k}>
            <button aria-label={label(k)} onClick={e=>open(e,k)}>
                <img className={style?.badge??"hl-icon"} alt={label(k)} src={badges[k].icon}/></button>
        </RowHint>)}
        {extra>0&&<button data-native-row={!!style} className={style?.counter} aria-label={extra+" more badges"} onClick={e=>open(e,visible[shown.length])}><span className={style?.countText}>+{extra}</span></button>}
        <span className={style?"hl-native-pencil":"hl-pencil"} data-overflow={extra>0}><RowHint>
            <button aria-haspopup="dialog" data-native-row={!!style} className={extra?style?.overflowPencil:style?.pencil} aria-label="Customise your badges" onClick={e=>open(e,visible[0],true)}>
                {style&&PencilIcon?<PencilIcon className={style.glyph} size="xs" color="currentColor"/>:
                <svg className={style?.glyph} viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="m3 16 12-12 5 5-12 12H3zm13-13 1-1a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3l-1 1z"/></svg>}
            </button>
        </RowHint></span>
    </span>;
}

// Keep the alias editor independent of Discord's credential form.
let usernameDialog:HTMLDialogElement|undefined;
function editLocalUsername(button:HTMLButtonElement, id:string, username:string) {
    if(usernameDialog)return;
    const dialog=document.createElement("dialog");
    usernameDialog=dialog;
    dialog.className="hl-root hl-username";
    dialog.setAttribute("aria-labelledby","hl-username-title");
    const root=createRoot(dialog);
    const close=()=>{
        dialog.close();
        dialog.remove();
        root.unmount();
        if(usernameDialog===dialog)usernameDialog=undefined;
    };
    function UsernameForm() {
        const [busy,setBusy]=React.useState(false);
        const [error,setError]=React.useState("");
        async function save(event:React.FormEvent<HTMLFormElement>) {
            event.preventDefault();
            const current=active(id);
            if(!current||busy||current.username!==username)return;
            const value=String(new FormData(event.currentTarget).get("username")??"");
            const config=normalize({...current,username:value},id);
            if(!config.username)return setError("Enter a username.");
            if(config.username===username)return close();
            setBusy(true);
            try {
                await set(key(id),config);
                if(active(id)===current)publish({...state,config});
            } catch {
                setBusy(false);
                setError("Could not save the username. Try again.");
            }
        }
        return <form onSubmit={save}>
            <button className="hl-dismiss" aria-label="Close" type="button" onClick={close}>
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 5l14 14M19 5 5 19"/></svg>
            </button>
            <h3 id="hl-username-title">Change your username</h3>
            <p>Enter a new username for your {larpTitle()} profile.</p>
            <label>Username<input name="username" autoFocus autoComplete="off" spellCheck={false} defaultValue={username} disabled={busy} required maxLength={32}/></label>
            <small>Only you can see this username.</small>
            {error&&<p role="alert">{error}</p>}
            <button className="hl-account" type="button" disabled={busy} onClick={()=>{close();button.click();}}>Edit Discord account</button>
            <footer>
                <button type="button" disabled={busy} onClick={close}>Cancel</button>
                <button className="hl-save" disabled={busy}>Done</button>
            </footer>
        </form>;
    }
    dialog.onclick=e=>{if(e.target===dialog)close();};
    dialog.oncancel=event=>{event.preventDefault();close();};
    dialog.onkeydown=event=>event.stopPropagation();
    document.body.append(dialog);
    dialog.showModal();
    root.render(<UsernameForm/>);
    dialog.addEventListener("hl-dismiss",close,{once:true});
}

// Some account panels render username text directly from the store. Limit the
// fallback to profile headers and the signed-in account panel, never messages.
const handles=new Map<Text,{before:string;after:string}>();
const mounts=new Map<HTMLElement,{host:HTMLElement;root:ReturnType<typeof createRoot>}>();
let observer:MutationObserver|undefined;
let frame=0;
let accountEdit:AbortController|undefined;
function syncPresentation(keepViewer:boolean) {
    if(!keepViewer)closeViewer?.();
    accountEdit?.abort();
    usernameDialog?.dispatchEvent(new Event("hl-dismiss"));
    observer?.disconnect();
    cancelAnimationFrame(frame);
    for(const [text,{before,after}] of handles) if(text.data===after)text.data=before;
    handles.clear();
    for(const [element,{host,root}] of mounts) {
        root.unmount();host.remove();element.removeAttribute("data-hl-replaced");
    }
    mounts.clear();
    const user=UserStore.getCurrentUser();
    const p=user&&active(user.id);
    if(!running || !user || !p)return;
    const items=icons(p);
    if(!items.length&&!p.username)return;
    const sources=new Set(items.map(k=>badges[k].icon));
    const isBadge=(image:HTMLImageElement)=>items.includes(image.dataset.hlIcon as Badge)||sources.has(image.src);
    const accountValue='[role="dialog"] [class*="categories_"] [class*="baseControlItemTrailingElement_"]:has(button) [class*="defaultColor_"]';
    if(p.username) {
        accountEdit=new AbortController();
        document.addEventListener("click",event=>{
            // Programmatic clicks pass through for the explicit Discord account action.
            if(!event.isTrusted||!(event.target instanceof Element))return;
            const button=event.target.closest("button");
            const trailing=button?.closest('[class*="baseControlItemTrailingElement_"]');
            const value=trailing?.querySelector(accountValue);
            if(!button||!value||trailing?.querySelectorAll("button").length!==1||active(user.id)!==p)return;
            for(const [node,entry] of handles) {
                if(!value.contains(node)||node.data!==entry.after)continue;
                event.preventDefault();
                event.stopPropagation();
                editLocalUsername(button,user.id,p.username);
                return;
            }
        },{capture:true,signal:accountEdit.signal});
    }
    const pending=new Set<Element>([document.body]);
    const refresh=()=>{
        const roots=Array.from(pending).filter(el=>el.isConnected);
        pending.clear();
        for(const [element,{host,root}] of mounts) {
            if(element.isConnected&&host.isConnected&&Array.from(element.querySelectorAll("img")).some(isBadge))continue;
            root.unmount();host.remove();element.removeAttribute("data-hl-replaced");mounts.delete(element);
        }
        for(const text of handles.keys())if(!text.isConnected)handles.delete(text);
        for(const scope of roots) {
        if(items.length)for(const image of scope.querySelectorAll<HTMLImageElement>('img[data-hl-icon],img[src^="data:image/"]')) {
            if(!isBadge(image)||image.closest(".hl-root,.hl-local,.hl-directory,[data-hl-replaced]"))continue;
            const row=image.closest<HTMLElement>('[class*="badgeList"],[class*="badgeContainer"],[class*="badges_"],[aria-label*="badges" i]');
            if(!row||row.closest(".hl-local,.hl-root")||row.matches("dialog,[role=dialog]")||row.querySelector("h1,h2,h3,input")||mounts.has(row))continue;
            if(!image.hasAttribute("data-hl-icon")&&!row.closest('[class*="userProfile"],[class*="profileBody"],[class*="userPopout"],[class*="profileHeader"]'))continue;
            const host=document.createElement("span");
            host.className="hl-row-host";
            row.after(host);
            row.setAttribute("data-hl-replaced","");
            const root=createRoot(host);
            mounts.set(row,{host,root});
            root.render(<LocalRow items={items}/>);
        }
        if(!p.username)continue;
        const selector=accountValue+',[class*="userTag"],[class*="username"],[class*="userName"],[class*="nameTag"]';
        const targets=Array.from(scope.querySelectorAll(selector));
        if(scope.matches(selector))targets.push(scope);
        for(const el of targets) {
            if(!el.matches(accountValue)&&!el.closest('[class*="userProfile"],[class*="userPopout"],[class*="profileBody"],[class*="profileHeader"],[class*="accountProfile"],[class*="panels_"] [class*="nameTag"],[class*="accountPanel"],[class*="accountPopout"],[class*="userPanel"],[class*="profile_"]'))continue;
            if(el.closest('[contenteditable=true],.hl-root,[class*="displayName"],[class*="nickname"]'))continue;
            const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
            for(let node=walker.nextNode() as Text|null;node;node=walker.nextNode() as Text|null) {
                const raw=node.data.trim();
                if(raw!==user.username&&raw!=="@"+user.username)continue;
                if(node.parentElement?.closest('[class*="displayName"],[class*="nickname"],[class*="title_"]'))continue;
                const after=node.data.replace(user.username,()=>p.username);
                if(after===node.data)continue;
                handles.set(node,{before:node.data,after});node.data=after;
            }
        }
        }
    };
    const schedule=(changes:MutationRecord[]=[])=>{
        for(const change of changes) {
            const el=change.target instanceof Element?change.target:change.target.parentElement;
            if(!el||el.closest(".hl-root,.hl-local,.hl-directory"))continue;
            if(change.type==="childList") {
                for(const node of change.addedNodes) {
                    if(node instanceof Element)pending.add(node.parentElement===document.body?node:el);
                    else if(node instanceof Text)pending.add(el.parentElement??el);
                }
            } else pending.add(el.parentElement??el);
        }
        if(!frame)frame=requestAnimationFrame(()=>{frame=0;refresh();});
    };
    frame=0;
    observer=new MutationObserver(schedule);
    observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["src"]});
    schedule();
}


export function startLarp() {
    if (running) return;
    running=true;
    UserStore.addChangeListener(changed);
    addProfileBadge(provider);
    void loadAccount(true);
}
export function stopLarp() {
    if (!running) return;
    running=false;
    revision++;
    UserStore.removeChangeListener(changed);
    removeProfileBadge(provider);
    publish({id:"",config:initial(),loading:true,error:""});
}
const iconKeys=Object.keys(tabIcons) as TabIcon[];
function iconName(id:TabIcon) {
    return id.replace(/-2$/, "").replaceAll("-", " ").replace(/^./, c=>c.toUpperCase());
}
function TabGlyph({id,width=20,height=20}:IconProps & {id:TabIcon}) {
    const Shape=tabIcons[id];
    return <svg aria-hidden="true" data-tab-icon={id} width={width} height={height} viewBox="0 0 24 24"
        fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <Shape/>
    </svg>;
}
const savedIcon=()=>state.config.tabIcon;
export function LarpIcon({width,height}:IconProps) {
    const id=React.useSyncExternalStore(subscribe,savedIcon);
    return <TabGlyph id={id} width={width} height={height}/>;
}
function IconPicker({draft,choose}:{draft:Config;choose:(id:TabIcon)=>void}) {
    const [query,search]=React.useState("");
    const term=query.trim().toLowerCase();
    const matches=iconKeys.filter(id=>iconName(id).toLowerCase().includes(term));
    return <>
        <div className="hl-tab-preview">
            <TabGlyph id={draft.tabIcon}/><strong>{draft.tabName.trim()||"Larp"}</strong>
        </div>
        <div className="hl-picker-title">
            <strong>Sidebar icon</strong><span>{iconName(draft.tabIcon)}</span>
            <button disabled={draft.tabIcon==="mask"} onClick={()=>{choose("mask");search("");}}>Reset icon</button>
        </div>
        <input type="search" className="hl-icon-search" aria-label="Search icons" placeholder={"Search "+iconKeys.length+" icons"}
            value={query} onChange={e=>search(e.currentTarget.value)}/>
        <div className="hl-icon-grid" role="group" aria-label="Sidebar icons">
            {matches.map(id=><button key={id} title={iconName(id)} aria-label={iconName(id)}
                aria-pressed={draft.tabIcon===id} onClick={()=>choose(id)}><TabGlyph id={id}/></button>)}
            {!matches.length&&<p>No icons found. Try another name.</p>}
        </div>
    </>;
}
function Segments<T extends string>({items,value,change,title}:{items:readonly T[];value:T;change:(s:T)=>void;title:string}) {
    return <div role="group" aria-label={title} className="hl-segments">{items.map(item=>
        <button key={item} aria-pressed={value===item} onClick={()=>change(item)}>{item}</button>)}</div>;
}
function Toggle({title,on,change}:{title:string;on:boolean;change:()=>void}) {
    return <button role="switch" aria-checked={on} onClick={change} className="hl-toggle">{title}<i/></button>;
}
function Editor({saved}:{saved:Snapshot}) {
    const [draft,update]=React.useState(saved.config);
    const [page,show]=React.useState("Badges");
    const [query,search]=React.useState("");
    const [selectedOnly,filter]=React.useState(false);
    const [busy,lock]=React.useState(false);
    const [status,notify]=React.useState("");
    const p=draft;
    const name=UserStore.getCurrentUser()?.username||"You";
    const dirty=JSON.stringify(draft)!==JSON.stringify(saved.config);
    function toggleBadge(id:Badge) {
        const previous=family(id)!=="Profile" && p.badges.find(k=>family(k)===family(id));
        if(previous&&previous!==id)patch(replaceTier(p,previous,id));
        else patch({badges:p.badges.includes(id)?p.badges.filter(k=>k!==id):[...p.badges,id]});
    }
    function patch(next:Partial<Config>) {notify("");update({...draft,...next});}
    async function save() {
        if (busy || !dirty || !running || saved.id!==account()) return;
        const token=revision;
        const config=normalize(draft);
        lock(true);
        try {
            await set(key(saved.id),config);
            if (running && token===revision && saved.id===account()) {
                publish({...saved,config});update(config);
                notify(config.enabled?"Applied locally":"Saved · "+larpTitle()+" is off");
            }
        } catch { notify("Save failed. Try again."); }
        finally {lock(false);}
    }
    const matches=(id:Badge)=>query.toLowerCase().trim().split(/\s+/).every(w=>
        (badges[id].group+" "+label(id)+" "+id).toLowerCase().includes(w));
    const sections=groups.map(group=>({group,items:extras.filter(k=>badges[k].group===group &&
        matches(k)&&(!selectedOnly||p.badges.includes(k)))})).filter(g=>g.items.length);
    const tierRows=(["nitro","boost"] as const).map(kind=>({kind,items:tiers[kind].map((months,i)=>({
        id:(kind+"_"+(i+1)) as Badge,months,level:i+1
    })).filter(t=>matches(t.id)&&(!selectedOnly||p[kind]===t.level))})).filter(g=>g.items.length);
    return <div className="hl-root">
        <header><div><h2>{larpTitle()}</h2><p>Local changes for @{saved.config.enabled && saved.config.username || name}. Only you can see them.</p></div>
            <Toggle title={"Enable "+larpTitle()} on={draft.enabled} change={()=>{if(!busy)patch({enabled:!draft.enabled});}}/></header>
        <fieldset disabled={busy}>
            <Segments title="Customize" items={["Tab name","Identity","Badges"]} value={page} change={show}/>
            {page==="Tab name"&&<div className="hl-editor">
                <label>Sidebar name<input placeholder="Larp" maxLength={24} value={p.tabName}
                    onChange={e=>patch({tabName:e.currentTarget.value})}/></label>
                <IconPicker draft={p} choose={tabIcon=>patch({tabIcon})}/>
            </div>}
            {page==="Identity"&&<div className="hl-editor">
                <label>Local display name<input placeholder={name} maxLength={32} value={p.alias} onChange={e=>patch({alias:e.currentTarget.value})}/></label>
                <label>Username<input placeholder={"@"+name} maxLength={32} value={p.username} onChange={e=>patch({username:e.currentTarget.value.replace(/^@+/,"")})}/></label>
                <label>Pronouns<input placeholder="Use account pronouns" maxLength={32} value={p.pronouns} onChange={e=>patch({pronouns:e.currentTarget.value})}/></label>
                <label>About me<textarea rows={3} placeholder="Use account bio" maxLength={96} value={p.tagline} onChange={e=>patch({tagline:e.currentTarget.value})}/></label>
            </div>}
            {page==="Badges"&&<>
                <div className="hl-toolbar">
                    <input aria-label="Search badges" type="search" value={query} placeholder="Search badges" onChange={e=>search(e.currentTarget.value)}/>
                    <button aria-pressed={selectedOnly} onClick={()=>filter(!selectedOnly)}>Selected ({icons(p).length})</button>
                    <button disabled={!icons(p).length} onClick={()=>{filter(false);patch({badges:[],nitro:0,boost:0});}}>Clear all</button>
                </div>
                {tierRows.map(({kind,items})=><section key={kind}>
                    <h3>{kind==="nitro"?"Nitro":"Server boost"}</h3>
                    <div className="hl-tiers">{items.map(({id,level,months})=>
                        <button key={id} title={label(id)} aria-label={label(id)} aria-pressed={p[kind]===level}
                            onClick={()=>patch({[kind]:p[kind]===level?0:level})}><BadgeImage id={id}/>{months} mo</button>)}</div>
                </section>)}
                {sections.map(({group,items})=><section key={group}>
                    <h3>{group}</h3>
                    <div className="hl-options">{items.map(id=>{
                        const on=p.badges.includes(id);
                        return <button key={id} aria-label={badges[id].label} aria-pressed={on} onClick={()=>toggleBadge(id)}>
                            <BadgeImage id={id}/>{badges[id].label}</button>;
                    })}</div>
                </section>)}
                {!sections.length&&!tierRows.length&&<p className="hl-empty">{selectedOnly?"No selected badges match.":"No badges match this search."}</p>}
            </>}
            <footer>{page==="Tab name"
                ? <button onClick={()=>patch({tabName:""})}>Reset name</button>
                : <button onClick={()=>{filter(false);search("");patch(initial());}}>Reset</button>}<span role="status">{status||(dirty?"Unsaved changes":"")}</span>
                {dirty&&<button onClick={()=>{update(saved.config);notify("");}}>Discard</button>}
                <button className="hl-save" disabled={!dirty} onClick={save}>{busy?"Saving…":"Save changes"}</button>
            </footer>
        </fieldset>
    </div>;
}
export function LarpTab() {
    const saved=React.useSyncExternalStore(subscribe,snapshot);
    if (saved.loading || !saved.id) return <p className="hl-root">{saved.loading?"Loading settings…":"Sign in to customize your profile."}</p>;
    if (saved.error) return <div className="hl-root">{saved.error} <button onClick={()=>void loadAccount(true)}>Retry</button></div>;
    return <Editor key={saved.id} saved={saved}/>;
}
