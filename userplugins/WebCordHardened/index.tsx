// HexCord adaptation of OpenCord · src/illegalcordplugins/WebCordHardened/index.ts
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
const settings=definePluginSettings({
    devices:{type:OptionType.BOOLEAN,default:true,description:"Return an empty device list. This can affect voice settings."},
    notifications:{type:OptionType.BOOLEAN,default:true,description:"Decline notification permission requests from this renderer"}
});
let active=false;
const cleanup:Array<()=>void>=[];
function protect() {
    const devices=navigator.mediaDevices;
    if(devices?.enumerateDevices) {
        const original=devices.enumerateDevices;
        const wrapped=()=>active && settings.store.devices ? Promise.resolve([]) : original.call(devices);
        devices.enumerateDevices=wrapped;
        cleanup.push(()=>{ if(devices.enumerateDevices===wrapped) devices.enumerateDevices=original; });
    }
    if(typeof Notification!=="undefined") {
        const original=Notification.requestPermission;
        const wrapped:typeof original=(callback)=>{
            if(!active || !settings.store.notifications) return original.call(Notification,callback);
            callback?.("denied");
            return Promise.resolve("denied");
        };
        Notification.requestPermission=wrapped;
        cleanup.push(()=>{ if(Notification.requestPermission===wrapped) Notification.requestPermission=original; });
    }
}
function stop(){ active=false;cleanup.splice(0).reverse().forEach(fn=>fn()); }

export default definePlugin({
    name: "WebCordHardened",
    description: "Restrict browser media device enumeration and notification permission prompts until disabled.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Privacy"],
    settings,
    start(){ active=true; try { protect(); } catch(error) {stop();throw error;} },
    stop
});
