// HexCord adaptation of TestCord · src/testcordplugins/obsRemoteControl/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { TextInput, useEffect, useRef, useState } from "@webpack/common";
const settings=definePluginSettings({ port:{type:OptionType.NUMBER, default:4455, min:1024,max:65535,description:"OBS WebSocket v5 loopback port"} });
const sockets=new Set<WebSocket>();
export async function authentication(password:string,salt:string,challenge:string) {
    const hash=async (value:string)=>btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value)))));
    return hash(await hash(password+salt)+challenge);
}
let active=false;
function disconnect(){ sockets.forEach(ws=>ws.close());sockets.clear(); }
function Panel(){
    const [password,set]=useState("");
    const [status,notify]=useState("Disconnected");
    const [online,ready]=useState(false);
    const socket=useRef<WebSocket|undefined>(undefined);
    function close(){
        const ws=socket.current;
        if(ws){sockets.delete(ws);socket.current=undefined;ws.close();}
        ready(false);notify("Disconnected");
    }
    useEffect(()=>close,[]);
    function request(requestType:string){
        if(active && socket.current && sockets.has(socket.current) && socket.current.readyState===WebSocket.OPEN)
            socket.current.send(JSON.stringify({op:6,d:{requestType,requestId:crypto.randomUUID()}}));
    }
    function connect(){
        close();
        if(!active) return notify("Enable OBSRemoteControl first.");
        const port=settings.store.port;
        if(!Number.isInteger(port)||port<1024||port>65535) return notify("Invalid port");
        let secret=password;
        set("");
        try {
            const ws=socket.current=new WebSocket("ws://127.0.0.1:"+port,"obswebsocket.json");
            sockets.add(ws);notify("Connecting…");
            ws.onclose=()=>{sockets.delete(ws);if(socket.current===ws) close();};
            ws.onmessage=async e=>{
                if(socket.current!==ws) return;
                try{
                    const {op,d}=JSON.parse(e.data);
                    if(op===0){
                        const auth=d.authentication;
                        const response=auth ? await authentication(secret,auth.salt,auth.challenge) : undefined;
                        secret="";
                        if(socket.current===ws) ws.send(JSON.stringify({op:1,d:{rpcVersion:1,eventSubscriptions:0,authentication:response}}));
                    } else if(op===2){ready(true);request("GetReplayBufferStatus");}
                    else if(op===7){
                        if(!d.requestStatus.result) notify("OBS rejected "+d.requestType+". Check replay buffer settings.");
                        else if(d.requestType==="GetReplayBufferStatus") notify(d.responseData.outputActive?"Buffer running":"Buffer stopped");
                        else if(d.requestType==="SaveReplayBuffer") notify("Replay saved");
                        else request("GetReplayBufferStatus");
                    }
                } catch {if(socket.current===ws) close();}
            };
        } catch {notify("Connection unavailable");}
    }
    return <><TextInput type="password" aria-label="OBS WebSocket password" placeholder="OBS password for this connection" value={password} onChange={set}/>
        <Button onClick={connect}>Connect locally</Button><Button onClick={close}>Disconnect</Button>
        <p role="status">{status}</p>
        {["Start","Save","Stop"].map(k=><Button key={k} disabled={!online} onClick={()=>request(k+"ReplayBuffer")}>{k} replay buffer</Button>)}
        <p>Closing this panel disconnects. OBS keeps its selected buffer state.</p></>;
}

export default definePlugin({
    name: "OBSRemoteControl",
    description: "Control the OBS replay buffer on this computer through an explicit local WebSocket connection.",
    authors: [{ name: "FawazT", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,settingsAboutComponent:()=>isPluginEnabled("OBSRemoteControl") ? <Panel/> : <p>Enable the plugin to use these controls.</p>,
    start(){active=true;}, stop(){active=false;disconnect();}, flux:{LOGOUT:disconnect}
});
