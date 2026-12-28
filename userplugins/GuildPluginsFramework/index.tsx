// HexCord adaptation of Argon · src/argonplugins/guildPluginsFramework/index.ts
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import { disableStyle, enableStyle } from "@api/Styles";
import Plugins from "~plugins";
import { GuildStore, SelectedGuildStore, UserStore, useState, useStateFromStores } from "@webpack/common";
import { scope, debounce } from "../ArgonCoreAPI";
const settings=definePluginSettings({
    rules:{type:OptionType.CUSTOM,default:{} as Record<string,string[]>}
});
const owned=new Set<string>();
let resources:ReturnType<typeof scope>|undefined;
function eligible(p:typeof Plugins[string]){
    return p && p.managedStyle && !p.required && !p.hidden && !p.patches && !p.commands && !p.start && !p.stop &&
        !p.flux && !p.contextMenus && !p.dependencies?.length && !p.settings && !p.onBeforeMessageSend;
}
function currentKey(){
    const guild=SelectedGuildStore.getGuildId(), user=UserStore.getCurrentUser()?.id;
    return user&&guild&&GuildStore.getGuild(guild)?user+":"+guild:"";
}
function apply(key:string){
    const selected=new Set(key?settings.store.rules[key]??[]:[]);
    for(const name of owned){
        const p=Plugins[name];
        if(selected.has(name)&&p&&!isPluginEnabled(name)&&!p.started)continue;
        if(p?.managedStyle&&!p.started&&!isPluginEnabled(name))disableStyle(p.managedStyle);
        owned.delete(name);
    }
    for(const name of selected){
        const p=Plugins[name];
        if(!eligible(p)||p.started||isPluginEnabled(name))continue;
        if(enableStyle(p.managedStyle!))owned.add(name);
    }
}
function Panel(){
    const key=useStateFromStores([UserStore,GuildStore,SelectedGuildStore],currentKey);
    const [query,set]=useState("");
    const {rules}=settings.use(["rules"]);
    if(!key)return <p>Open a server before configuring styles.</p>;
    const names=rules[key]??[];
    return <><p>{GuildStore.getGuild(key.split(":")[1])?.name} · {names.length} selected. Globally enabled styles stay on everywhere.</p>
        <input aria-label="Search styles" value={query} onChange={e=>set(e.currentTarget.value)}/>
        <div style={{maxHeight:320,overflow:"auto"}}>{Object.keys(Plugins).sort().filter(n=>eligible(Plugins[n])&&n.toLowerCase().includes(query.toLowerCase())).map(name=>
            <label key={name} style={{display:"block",padding:6}}>
                <input type="checkbox" checked={names.includes(name)} disabled={isPluginEnabled(name)&&!names.includes(name)}
                    onChange={()=>{
                        if(key!==currentKey()||!resources)return;
                        settings.store.rules={...rules,[key]:names.includes(name)?names.filter(n=>n!==name):[...names,name]};
                        apply(key);
                    }}/> {name}{isPluginEnabled(name)?" (global)":""}
            </label>)}</div>
        <Button onClick={()=>{if(resources&&key===currentKey()){const next={...rules};delete next[key];settings.store.rules=next;apply(key);}}}>Clear this server</Button></>;
}

export default definePlugin({
    name: "GuildPluginsFramework",
    description: "Activate selected CSS-only plugins while viewing a particular server. Global switches take priority.",
    authors: [{ name: "Zarak", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    dependencies:["ArgonCoreAPI"],settings,
    start(){
        const ownedScope=resources=scope("GuildPluginsFramework");
        const refresh=debounce(()=>{if(resources===ownedScope)apply(currentKey());},0);
        ownedScope.track(()=>apply(""));
        ownedScope.track(refresh.cancel);
        ownedScope.watch(SelectedGuildStore,refresh);
        ownedScope.watch(UserStore,refresh);
        ownedScope.watch(GuildStore,refresh);
        ownedScope.settings((_,path)=>{if(path?.endsWith(".enabled"))refresh();});
        refresh();
    },
    stop(){resources?.close();resources=undefined;},
    settingsAboutComponent: () => isPluginEnabled("GuildPluginsFramework") ? <Panel/> : <p>Enable GuildPluginsFramework to use these controls.</p>
});
