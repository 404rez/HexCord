// HexCord adaptation of OpenCord · src/illegalcordplugins/presenceLab/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { TextInput, useState } from "@webpack/common";
interface Row { operator:string; target:string; note:string; start:number; end:number; }
const settings=definePluginSettings({ rows:{ type:OptionType.CUSTOM, default:[] as Row[] } });
function Panel() {
    const { rows }=settings.use(["rows"]);
    const [operator,set]=useState("");
    const [target,select]=useState("");
    const [note,write]=useState("");
    return <><TextInput aria-label="Operator" placeholder="Operator alias" value={operator} onChange={set}/>
        <TextInput aria-label="Target" placeholder="Test target" value={target} onChange={select}/>
        <TextInput aria-label="Observation" placeholder="Observation" value={note} onChange={write}/>
        <Button disabled={!operator.trim() || !target.trim()} onClick={()=>{
            settings.store.rows=[{operator,target,note,start:Date.now(),end:0},...rows].slice(0,200);
        }}>Start session</Button>
        {rows.map((r,i)=><div key={r.start}><p>{new Date(r.start).toLocaleString()} · {r.operator} → {r.target} · {r.note}</p>
            {r.end ? Math.round((r.end-r.start)/1000)+" s" : <Button onClick={()=>{
                settings.store.rows=rows.map((v,n)=>n===i ? {...v,end:Date.now(),note:note || v.note} : v);
            }}>End with observation</Button>}
            <Button onClick={()=>settings.store.rows=rows.filter((_,n)=>n!==i)}>Delete</Button></div>)}</>;
}

export default definePlugin({
    name: "PresenceLab",
    description: "Record and compare manual presence test sessions locally with operator, target and duration.",
    authors: [{ name: "clrxxo", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Developers"],
    settings, settingsAboutComponent:()=>isPluginEnabled("PresenceLab") ? <Panel/> : <p>Enable the plugin to use these controls.</p>,
});
