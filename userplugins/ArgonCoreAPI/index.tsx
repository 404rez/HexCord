// HexCord adaptation of Argon · src/argonplugins/ArgonCoreAPI/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import Plugins from "~plugins";
import { SettingsStore } from "@api/Settings";
import { useState } from "@webpack/common";
export function debounce<T extends (...args: any[]) => void>(fn: T, ms: number) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastArgs: any[] | undefined;
    let lastThis: any;

    function debounced(this: any, ...args: any[]) {
        lastArgs = args;
        lastThis = this;
        clearTimeout(timer);
        timer = setTimeout(() => {
            timer = undefined;
            fn.apply(lastThis, lastArgs as any[]);
        }, ms);
    }

    debounced.cancel = () => {
        clearTimeout(timer);
        timer = undefined;
    };

    debounced.flush = () => {
        if (timer === undefined) return;
        clearTimeout(timer);
        timer = undefined;
        fn.apply(lastThis, lastArgs as any[]);
    };

    return debounced as T & { cancel(): void; flush(): void; };
}

export class EventBus<Events extends Record<string, any> = Record<string, any>> {
    private listeners = new Map<keyof Events, Set<(payload: any) => void>>();

    on<K extends keyof Events>(event: K, handler: (payload: Events[K]) => void): () => void {
        if (!this.listeners.has(event)) this.listeners.set(event, new Set());
        this.listeners.get(event)!.add(handler);
        return () => this.off(event, handler);
    }

    off<K extends keyof Events>(event: K, handler: (payload: Events[K]) => void): void {
        this.listeners.get(event)?.delete(handler);
    }

    emit<K extends keyof Events>(event: K, payload: Events[K]): void {
        this.listeners.get(event)?.forEach(handler => {
            try {
                handler(payload);
            } catch (e) {
                console.error(`EventBus handler for "${String(event)}" threw`, e);
            }
        });
    }

    clear(): void {
        this.listeners.clear();
    }
}




const settings=definePluginSettings({
    warn:{type:OptionType.BOOLEAN,default:true,description:"Log cleanup errors for scoped integrations"}
});
export function findPluginByName(raw:string){
    const value=raw.trim().toLowerCase();
    return Object.values(Plugins).find(p=>p.name.toLowerCase()===value);
}
const scopes=new Map<string,Set<()=>void>>();
export function scope(name:string){
    dispose(name);
    const entries=new Set<()=>void>();
    scopes.set(name,entries);
    return {
        track(fn:()=>void){entries.add(fn);},
        watch(store:{addChangeListener(cb:()=>void):void;removeChangeListener(cb:()=>void):void},fn:()=>void){
            store.addChangeListener(fn);
            entries.add(()=>store.removeChangeListener(fn));
        },
        settings(fn:(data:unknown,key:string)=>void){
            SettingsStore.addGlobalChangeListener(fn);
            entries.add(()=>SettingsStore.removeGlobalChangeListener(fn));
        },
        close(){if(scopes.get(name)===entries)dispose(name);}
    };
}
function dispose(name:string){
    const entries=scopes.get(name);
    scopes.delete(name);
    for(const fn of [...entries??[]].reverse()){
        try{fn();}catch(e){if(settings.store.warn)console.warn("[ArgonCoreAPI]",name,e);}
    }
    entries?.clear();
}
function Panel(){
    const [query,set]=useState("");
    const [,update]=useState(0);
    const plugin=findPluginByName(query);
    return <><input aria-label="Inspect plugin by name" placeholder="Exact plugin name" value={query} onChange={e=>set(e.currentTarget.value)}/>
        {query&&<p>{plugin?plugin.name+" · "+(plugin.started?"running":"stopped")+" · "+Object.keys(plugin.flux??{}).length+" event handlers":"No matching plugin"}</p>}
        <Button onClick={()=>update(x=>x+1)}>Refresh resource counts</Button>
        {scopes.size===0&&<p>No active consumers.</p>}
        {[...scopes].map(([n,s])=><p key={n}>{n} · {s.size} cleanup handlers</p>)}</>;
}

export default definePlugin({
    name: "ArgonCoreAPI",
    description: "Manage scoped plugin listeners and inspect live resource ownership. Provides reusable plugin lookup and event helpers.",
    authors: [{ name: "Zarak", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Developers"],
    settings,stop(){for(const key of [...scopes.keys()])dispose(key);},
    settingsAboutComponent: () => isPluginEnabled("ArgonCoreAPI") ? <Panel/> : <p>Enable ArgonCoreAPI to use these controls.</p>
});
