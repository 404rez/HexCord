// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted for HexCord from nightcord · src/plugins/seeSummaries/index.tsx by mantikafasi.
// Copyright (c) 2024–2026 Vendicated and contributors.
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { Modal, openModal, closeModal, useState, TextInput } from "@webpack/common";
import { MessageStore, SelectedChannelStore, ChannelStore, RelationshipStore, NavigationRouter } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { OptionType } from "@utils/types";
const settings=definePluginSettings({
    days:{type:OptionType.SLIDER,description:"Maximum age of summaries, in days",markers:[1,3,7,14,30],default:3,stickToMarkers:true}
});
type Row={id:string;topic:string;description:string;time:number};
const recent=new Map<string,Row[]>();
function receive(data:{channel_id:string;summaries:{id:string;unsafe:boolean;end_id:string;topic:string;summ_short:string}[]}){
    if(!Array.isArray(data.summaries)||!ChannelStore.getChannel(data.channel_id))return;
    const entries=new Map<string,Row>();
    for(const s of data.summaries){
        if(!s?.unsafe&&s?.topic&&s.end_id) entries.set(s.id,{id:s.end_id,topic:s.topic,description:s.summ_short,time:Date.now()});
    }
    const previous=recent.get(data.channel_id)??[];
    recent.set(data.channel_id,[...entries.values(),...previous.filter(p=>![...entries.values()].some(e=>e.id===p.id))].slice(0,50));
    if(recent.size>50)recent.delete(recent.keys().next().value!);
}
type Message={id:string;content:string;timestamp:{getTime():number};author:{id:string}};
export function topics(messages:Message[],cutoff:number){
    const groups:Message[][]=[];
    for(const m of messages.slice(-200)){
        const time=m.timestamp.getTime();
        if(!m.content||time<cutoff||RelationshipStore.isBlockedOrIgnored(m.author.id))continue;
        const group=groups.at(-1);
        if(!group||time-group.at(-1)!.timestamp.getTime()>15*60000) groups.push([m]);
        else group.push(m);
    }
    return groups.reverse().map(group=>{
        const words=new Map<string,number>();
        for(const m of group)for(const word of new Set(m.content.toLowerCase().match(/\p{L}{4,}/gu))){
            if(!/^(?:this|that|there|with|what|have|from|they|just|your|https|will|about)$/.test(word)) words.set(word,(words.get(word)??0)+1);
        }
        const terms=[...words].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([term])=>term);
        const first=group[0];
        return {id:first.id,topic:terms.join(" · ")||"Conversation",time:first.timestamp.getTime(),
            description:group.length+" messages · "+new Set(group.map(m=>m.author.id)).size+" participants"};
    });
}
function Panel({initial}:{initial:string}){
    const [filter,set]=useState(initial);
    const id=SelectedChannelStore.getChannelId();
    const channel=ChannelStore.getChannel(id);
    if(!channel)return <p>Open a channel first.</p>;
    const cutoff=Date.now()-settings.store.days*86400000;
    const messages=MessageStore.getMessages(id)._array;
    const native=recent.get(id)?.filter(row=>row.time>=cutoff&&messages.some(m=>m.id===row.id))??[];
    const rows=[...native,...topics(messages,cutoff)].filter(row=>row.topic.toLowerCase().includes(filter.toLowerCase()));
    return <><p>{native.length} Discord summaries received this session. Local topics use the last 200 loaded messages and split after 15 minutes of inactivity.</p>
        <TextInput value={filter} onChange={set} aria-label="Filter topics" placeholder="Filter topics"/>
        {rows.length===0&&<p>No recent conversations found.</p>}
        {rows.map((r,i)=><div key={i} style={{marginBlock:12}}><Button onClick={()=>{
            if(!enabled||!ChannelStore.getChannel(id))return;
            close();NavigationRouter.transitionTo("/channels/"+(channel.guild_id||"@me")+"/"+id+"/"+r.id);
        }}>{r.topic}</Button><p>{new Date(r.time).toLocaleString()} · {r.description}</p></div>)}</>;
}

const key="hc14-summaries";
let enabled=false;
function close(){closeModal(key);}
function clear(){recent.clear();close();}
function open(initial=""){
    if(!enabled) return;
    openModal(props=><Modal {...props} title="Summaries" size="md"><Panel initial={initial}/></Modal>,{modalKey:key});
}
export default definePlugin({
    name:"Summaries",
    description:"Browse recent Discord channel summaries or group loaded messages by conversation with local topic extraction.",
    authors:[{name:"mantikafasi",id:0n},{name:"HexCord",id:0n}],
    tags:["Chat", "Organisation"],
    start(){enabled=true;},
    stop(){enabled=false;clear();},
    flux:{LOGOUT:clear,CHANNEL_SELECT:close,CONVERSATION_SUMMARY_UPDATE:receive},
    toolboxActions:{"Summaries":()=>open()},
    settingsAboutComponent:()=> <Button disabled={!enabled} onClick={()=>open()}>Open Summaries</Button>,
    settings,
});
