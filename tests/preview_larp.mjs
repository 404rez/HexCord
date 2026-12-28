import {createRequire} from "node:module";
import {resolve,join} from "node:path";
import {readFileSync,writeFileSync} from "node:fs";
const host=resolve(process.argv[2]),qa=resolve(process.argv[3]);
const esbuild=createRequire(join(host,"package.json"))("esbuild");
const mock=join(qa,"larp-host.js");
writeFileSync(mock, String.raw`
import React from 'react';
export {React};
export const NavigationRouter={transitionTo:path=>window.qaRoute=path};
export function Tooltip({text,children}){
    const [visible,set]=React.useState(false);
    return React.createElement(React.Fragment,null,children({onFocus:()=>{},onBlur:()=>{},onClick:()=>set(false),onMouseEnter:()=>set(true),onMouseLeave:()=>set(false)}),
        visible&&!window.noTooltipHost&&React.createElement("span",{role:"tooltip",style:{position:"fixed",pointerEvents:"none"}},text));
}
function FixtureMini({children,title,onShow,unlock}) {
    // mini-premium-tooltip
    return React.createElement("div",{onMouseEnter:onShow,"data-mana-component":"mini-premium-tooltip","data-mini":title,"data-label":unlock?.label,
        "data-time":unlock?.timingStyle?.["--custom-badge-unlock-reveal"]},children,unlock?.graphic);
}
function FixtureHero({previousTierKey,onStart,size}) {
    // previousTierKey:
    React.useEffect(()=>onStart(false),[]);
    return React.createElement("span",{"data-signature":"previousTierKey:","data-hero":size,"data-prior":previousTierKey});
}
export const wreq=id=>id==="mini-premium-tooltip"?{FixtureMini}:{FixtureHero};
export const findByProps=()=>null;
export const findCssClasses=()=>null;
export const findModuleId=name=>window.fixtureMini?name:null;
export default function Boundary({children}){return children;}
export const findStoreLazy=()=>({getBadges:()=>window.fixtureMini?[{name:"Nitro",tiers:["Bronze","Silver","Gold"].map(name=>({key:name,name,complex_icon_static_url:"fixture"}))}]:[]});
export {createRoot} from "react-dom/client";
let uid='100';
const listeners=new Set();
const UserStore={
    getCurrentUser:()=>({id:uid,username:uid==="100"?"rez":"guest",globalName:uid==="100"?"Rez":"Guest",getAvatarURL:()=>"avatar.png"}),
    addChangeListener:f=>listeners.add(f),removeChangeListener:f=>listeners.delete(f)
};
export {UserStore};
let registered=null;
export function addProfileBadge(provider){registered=provider;}
export function removeProfileBadge(provider){if(registered===provider)registered=null;}
Object.assign(window,{
    switchAccount(id){uid=id;listeners.forEach(fn=>fn());},
    localBadges(userId){return registered?.getBadges({userId}).map(x=>x.id)??[];},
    badgeData(userId){return registered.getBadges({userId});},
    cleaned(){return !registered&&!listeners.size;}
});
`);
await esbuild.build({
    plugins:[{name:"larp-fixture",setup(build){
        build.onLoad({filter:/larp\.tsx$/},args=>({
            contents:readFileSync(args.path,"utf8")+"\nObject.assign(window,{normalize,tierRange,badgeKeys});",
            loader:"tsx"
        }));
    }}],
    stdin:{contents:'import React from "react";import {createRoot} from "react-dom/client";import {set} from "@api/DataStore";import {useLarpRow,larpUser,expandLarpBadges,LarpTab,useLarpTitle,startLarp,stopLarp,useLarpName,larpProfile} from "@larp";function Row({id}){return useLarpRow({displayProfile:{userId:id}})}function Test({id}){const props=useLarpName({author:{nick:"Original"},message:{author:{id}}});window["name"+id]=props.author;return null;}function Sidebar(){return <span id="sidebar">{useLarpTitle()}</span>}startLarp();createRoot(document.getElementById("root")).render(<><Sidebar/><LarpTab/><Test id="100"/><Test id="101"/></>);Object.assign(window,{mountRow:(el,id)=>createRoot(el).render(<Row id={id}/>),larpProfile,stopLarp,larpUser,expandLarpBadges,seedLarp:set});',loader:"tsx",resolveDir:qa},
    alias:{"@larp":join(host,"src/hexcord/larp.tsx"),"@api/DataStore":join(host,"src/api/DataStore/index.ts"),"@api/Badges":mock,"@webpack/common":mock,"@webpack":mock,"@components/ErrorBoundary":mock},
    define:{IS_REPORTER:"false","process.env.NODE_ENV":'"production"'},
    nodePaths:[join(qa,"node_modules")],bundle:true,outfile:join(qa,"larp.js")
});
writeFileSync(join(qa,"larp.html"),'<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="larp.css"><style>body{font:14px system-ui;background:#131417;color:white;margin:0;padding:16px 24px;max-width:940px;margin:auto}</style><main id=root></main><script src="larp.js"></script>');
