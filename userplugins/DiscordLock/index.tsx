// HexCord adaptation of OpenCord · src/testcordplugins/DiscordLock/index.ts
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { TextInput, useState, showToast } from "@webpack/common";
const settings=definePluginSettings({
    minutes:{type:OptionType.NUMBER,min:0,max:720,default:10,description:"Idle minutes to cover the client (0 disables idle)"},
    channels:{type:OptionType.STRING,default:"",description:"Channel or server IDs separated by commas"}
});
let pin="", last=0, active=false;
let timer: ReturnType<typeof setInterval>;
let dialog: HTMLDialogElement | undefined;
function resume(){ last=Date.now(); }
function lock() {
    if (!active || !pin || dialog) return;
    const d=dialog=document.createElement("dialog");
    d.style.cssText="inset:0;width:100vw;height:100vh;max-width:none;max-height:none;background:var(--background-base-lowest,#151619);color:var(--text-normal,#fff);border:0;display:grid;place-items:center";
    const form=document.createElement("form");
    const title=document.createElement("h2");
    title.textContent="HexCord · Enter session PIN";
    const field=document.createElement("input");
    field.type="password";
    field.autocomplete="off";
    field.inputMode="numeric";
    field.ariaLabel="Session PIN";
    field.style.cssText="margin:12px;padding:12px;border:1px solid currentColor";
    const button=document.createElement("button");
    button.textContent="Unlock";
    button.style.cssText="color:inherit;cursor:pointer";
    form.append(title,field,button);
    d.append(form);
    d.oncancel=e=>e.preventDefault();
    form.onsubmit=e=>{
        e.preventDefault();
        if(field.value===pin){ unlock(); return; }
        title.textContent="Incorrect PIN";
        field.value="";
        field.focus();
    };
    document.body.append(d);
    d.showModal();
    field.focus();
}
function unlock(){ dialog?.close(); dialog?.remove(); dialog=undefined; resume(); }
function key(e:KeyboardEvent) {
    resume();
    if(e.ctrlKey && e.shiftKey && e.code==="KeyL" && pin){ e.preventDefault(); lock(); }
}
function Panel(){
    const [value,set]=useState("");
    return <><p>Enable first. Ctrl+Shift+L covers this session only. Restarting clears the PIN. Notifications and calls continue.</p>
        <TextInput type="password" aria-label="New session PIN" value={value} onChange={set}/>
        <Button disabled={!active || !/^\d{6,12}$/.test(value)} onClick={()=>{
            pin=value;set("");resume();showToast({text:"Session PIN set"});
        }}>Set 6–12 digit PIN</Button></>;
}

export default definePlugin({
    name: "DiscordLock",
    description: "Cover the client with a local session PIN on idle, shortcut or entering selected channels.",
    authors: [{ name: "vejcowski", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy"],
    settings,settingsAboutComponent:()=>isPluginEnabled("DiscordLock") ? <Panel/> : <p>Enable the plugin to use these controls.</p>,
    toolboxActions: { "Lock session":lock },
    flux:{ CHANNEL_SELECT({channelId,guildId}) {
        const ids=settings.store.channels.split(",").map(s=>s.trim()).filter(Boolean);
        if(ids.includes(channelId) || ids.includes(guildId)) lock();
    }, LOGOUT(){ unlock(); pin=""; } },
    start() {
        active=true;resume();
        document.addEventListener("keydown",key,true);
        document.addEventListener("pointermove",resume);
        document.addEventListener("pointerdown",resume);
        timer=setInterval(()=>{ if(settings.store.minutes>0 && Date.now()-last>=settings.store.minutes*60000) lock(); },5000);
    },
    stop() {
        active=false; pin=""; unlock();
        document.removeEventListener("keydown",key,true);
        document.removeEventListener("pointermove",resume);
        document.removeEventListener("pointerdown",resume);
        clearInterval(timer);
    }
});
