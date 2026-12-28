// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted for HexCord from TestCord · src/testcordplugins/chatGPT/index.ts by x2b.
// Copyright (c) 2024–2026 Vendicated and contributors.
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { Modal, openModal, closeModal, useState, TextInput, useEffect, useRef } from "@webpack/common";
import { ApplicationCommandInputType, OptionalMessageOption, findOption } from "@api/Commands";
import { copyWithToast } from "@utils/discord";

function useJob(){
    const task=useRef<AbortController|null>(null);
    const [status,report]=useState("");
    const [busy,wait]=useState(false);
    useEffect(()=>()=>task.current?.abort(),[]);
    async function run(work:(signal:AbortSignal)=>Promise<string>){
        if(!enabled || task.current) return;
        const controller=task.current=new AbortController();
        wait(true); report("Working…");
        try{
            const value=await work(AbortSignal.any([controller.signal,AbortSignal.timeout(90000)]));
            if(!controller.signal.aborted) report(value);
        }catch{report("Request failed. Check your input, connection and permissions.");}
        finally{task.current=null;wait(false);}
    }
    return {busy,run,status};
}
async function allow(origin:string,name:string){
    if(IS_WEB || await VencordNative.csp.isDomainAllowed(origin,["connect-src"])) return "";
    const result=await VencordNative.csp.requestAddOverride(origin,["connect-src"],name);
    return result==="ok"?"Restart Discord to apply access to "+origin+".":"Permission not granted.";
}

export async function ask(secret:string,model:string,instructions:string,question:string,limit:number,signal:AbortSignal){
    if(!question.trim()||!secret||!model.trim()||!Number.isInteger(limit)||limit<1||limit>4096) throw Error();
    const res=await fetch("https://api.openai.com/v1/chat/completions",{
        method:"POST",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",signal,
        headers:{"Content-Type":"application/json",Authorization:"Bearer "+secret},
        body:JSON.stringify({model:model.trim(),max_completion_tokens:limit,store:false,
            messages:[...(instructions?[{role:"system",content:instructions}]:[]),{role:"user",content:question}]})
    });
    if(!res.ok) return "OpenAI returned HTTP "+res.status;
    const answer=(await res.json()).choices?.[0]?.message?.content;
    if(typeof answer!=="string"||!answer) throw Error();
    return answer;
}
function Panel({initial}:{initial:string}){
    const [prompt,type]=useState(initial);
    const [secret,set]=useState("");
    const [model,select]=useState("gpt-4o-mini");
    const [system,instruct]=useState("");
    const [limit,cap]=useState("500");
    const {busy,run,status}=useJob();
    return <><p>Sends only these inputs to OpenAI. API charges may apply. Enter a separate project key for each request.</p>
        <TextInput value={model} onChange={select} aria-label="Model ID"/>
        <TextInput value={system} onChange={instruct} placeholder="Optional instructions" aria-label="Instructions"/>
        <TextInput value={limit} onChange={cap} aria-label="Maximum completion tokens (1–4096)"/>
        <textarea value={prompt} onChange={e=>type(e.currentTarget.value)} style={{width:"100%"}} rows={5} aria-label="Question" maxLength={8000}/>
        <TextInput type="password" value={secret} onChange={set} placeholder="OpenAI API key" aria-label="OpenAI API key"/>
        <Button disabled={busy||!prompt.trim()} onClick={()=>run(async signal=>{
            set("");
            const notice=await allow("https://api.openai.com","ChatGPT");
            if(notice) return notice;
            if(!secret.trim()) return "Enter your OpenAI API key.";
            return ask(secret.trim(),model,system,prompt,Number(limit),signal);
        })}>Ask OpenAI</Button>
        <pre role="status" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",userSelect:"text"}}>{status}</pre>
        {status&&!busy&&<Button onClick={()=>copyWithToast(status)}>Copy result</Button>}</>;
}

const key="hc14-chatgpt";
let enabled=false;
function close(){closeModal(key);}
function open(initial=""){
    if(!enabled) return;
    openModal(props=><Modal {...props} title="ChatGPT" size="md"><Panel initial={initial}/></Modal>,{modalKey:key});
}
export default definePlugin({
    name:"ChatGPT",
    description:"Ask an OpenAI model using /chatgpt. Review the prompt and result privately with your own one-time API key.",
    authors:[{name:"x2b",id:0n},{name:"HexCord",id:0n}],
    tags:["Commands", "Utility"],
    start(){enabled=true;},
    stop(){enabled=false;close();},
    flux:{LOGOUT:close},
    toolboxActions:{"ChatGPT":()=>open()},
    settingsAboutComponent:()=> <Button disabled={!enabled} onClick={()=>open()}>Open ChatGPT</Button>,
    dependencies:["CommandsAPI"],
    commands:[{
        name:"chatgpt",description:"Review a question before sending it to OpenAI",
        inputType:ApplicationCommandInputType.BUILT_IN,
        options:[OptionalMessageOption],
        execute(args){open(findOption(args,"message",""));}
    }]
});
