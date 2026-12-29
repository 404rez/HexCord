import { createRequire } from "node:module";
import { resolve, join } from "node:path";
import { writeFileSync, mkdirSync } from "node:fs";
const host = resolve(process.argv[2]), qa = resolve(process.argv[3]);
mkdirSync(qa, {recursive:true});
const esbuild = createRequire(join(host,"package.json"))("esbuild");
const mock = join(qa,"mock.tsx");
writeFileSync(mock,String.raw`
import React from "react";
export { React };
export const {useState,useMemo,useRef,useEffect}=React;
export const AuthenticationStore={getId:()=>window.id},UserStore={getCurrentUser:()=>({id:window.id,username:"original",globalName:"Original"})};
export const UserProfileStore={getUserProfile:()=>({bio:window.bio})};
export const Constants={Endpoints:{USER_PROFILE:id=>id}},FluxDispatcher={dispatch(){}};
export const RestAPI={get:async()=>({body:{user:{id:window.id,bio:window.bio}}}),patch:async({body})=>{window.bio=body.bio;window.calls++}};
export const useStateFromStores=(_,fn)=>fn(), Menu={},showToast=console.log;
export const Logger=class {error=console.error;warn=console.warn};
export const get=async key=>JSON.parse(localStorage.getItem(key)??'null'),set=async(k,v)=>localStorage.setItem(k,JSON.stringify(v));
export const findStoreLazy=()=>({getBadges:()=>[],emitChange(){}});
export const findByPropsLazy=()=>({isSupported:()=>true,get:type=>({type,name:type,icon:{lightPNG:""}})});
export const definePluginSettings=()=>({}),OptionType={},classNameFactory=prefix=>name=>prefix+name;
export const escapeRegExp=s=>s, LazyComponent=fn=>React.memo(fn()),copyWithToast=()=>{},confirmAction=async()=>true;
export const emptyOverride={username:""},getUserOverride=()=>emptyOverride,saveUserOverride=()=>{},settings={store:{},plain:{}};
export const addProfileBadge=b=>window.provider=b,removeProfileBadge=()=>{},chooseFile=async()=>null;
export const Tooltip=({children})=>children({}),TextInput=({onChange,...props})=><input {...props} onChange={e=>onChange(e.target.value)}/>;
export const Heading="h3",Paragraph="p",Divider="hr",Button="button",DeleteIcon="span",PencilIcon="span",FormSwitch=({title,value,onChange})=><button onClick={()=>onChange(!value)}>{title}</button>,openPluginModal=()=>{};
export default Object.assign(x=>x,{wrap:x=>x});
`);
await esbuild.build({
    plugins:[{name:"discord-host",setup(build){
        build.onResolve({filter:/^@(api|components|plugins|utils|webpack)(\/|$)/},()=>({path:mock}));
    }}],
    stdin:{contents:`
        import React from 'react';
        import {createRoot} from 'react-dom/client';
        import plugin, {Editor,LarpIcon,larpTitle,larpProfile} from '@larp';
        import {readShared} from '@share';
        Object.assign(window,{React,plugin,larpTitle,larpProfile,readShared});
        plugin.start();
        createRoot(document.getElementById('root')).render(<><LarpIcon/><Editor/></>);
    `,loader:"tsx",resolveDir:qa},
    alias:{"@larp":join(host,"src/plugins/larp/index.tsx"),"@share":join(host,"src/plugins/larp/share.ts")},
    banner:{js:`window.id="100000000000000001";window.bio="My bio";window.calls=0;window.VencordNative={pluginHelpers:{Larp:{getRobloxId:async()=>12345}}};window.Vencord={Plugins:{plugins:{EditUsers:{getAvatarUrl(){},useAvatar(){}}}}};`},
    define:{IS_WEB:"false","process.env.NODE_ENV":'"production"'},
    nodePaths:[join(qa,"node_modules")],bundle:true,outfile:join(qa,"larp.js")
});
writeFileSync(join(qa,"larp.html"),'<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="larp.css"><style>body{background:#141519;color:#eee;font:14px system-ui;--text-default:white;--background-base-lowest:#222;--border-normal:#444}input,button{background:#25262b;color:white;border:1px solid #494949;border-radius:6px;padding:8px}h3{font-size:14px}</style><div id="settings-pane" style="height:100vh;overflow-y:auto;padding-inline:24px;box-sizing:border-box"><div id="root"></div></div><script src="larp.js"></script>');
