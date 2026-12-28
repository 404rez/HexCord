// HexCord adaptation of OpenCord · src/testcordplugins/crashHandlerEnhanched/index.ts
/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2022 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { NavigationRouter, showToast, useState } from "@webpack/common";
const settings=definePluginSettings({
    threshold:{type:OptionType.NUMBER,min:2,max:100,default:5,description:"Failures in 30 seconds before a recovery prompt"}
});
let events:{time:number;kind:string}[]=[];
let last=0;
function record(e:Event) {
    if(e.type==="error" && !(e instanceof ErrorEvent)) return;
    const time=Date.now();
    events=[{time,kind:e.type},...events].slice(0,100);
    if(time-last>60000 && events.filter(r=>time-r.time<=30000).length>=settings.store.threshold){
        last=time;
        showToast({ text:"Repeated renderer errors. Open CrashHandlerEnhanced to return home.",variant:"critical" });
    }
}
function Panel() {
    const [rows,set]=useState(events);
    return <><Button onClick={()=>set(events)}>Refresh</Button>
        <Button onClick={()=>{ events=[];set([]); }}>Clear history</Button>
        <Button onClick={()=>NavigationRouter.transitionTo("/channels/@me")}>Return home</Button>
        <p>Last 100 errors · {rows.length} recorded</p>
        {rows.map((r,i)=><p key={i}>{new Date(r.time).toLocaleTimeString()} · {r.kind}</p>)}</>;
}

export default definePlugin({
    name: "CrashHandlerEnhanced",
    description: "Track renderer failures in memory and offer recovery after repeated errors without saving error messages.",
    authors: [{ name: "Nuckyz", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Developers"],
    settings,settingsAboutComponent:()=>isPluginEnabled("CrashHandlerEnhanced") ? <Panel/> : <p>Enable the plugin to use these controls.</p>,
    start(){ window.addEventListener("error",record);window.addEventListener("unhandledrejection",record); },
    stop(){ window.removeEventListener("error",record);window.removeEventListener("unhandledrejection",record);events=[];last=0; }
});
