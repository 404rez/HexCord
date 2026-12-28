/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Windows media session setup adapted from Kittycord appleMusic.desktop.
import { RendererSettings } from "@main/settings";
import { spawn } from "node:child_process";
import { join } from "node:path";
import { createInterface } from "node:readline";
import type { IpcMainInvokeEvent } from "electron";
const POWERSHELL = join(process.env.SystemRoot ?? "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");

const HELPER_SCRIPT = `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$stdout = [Console]::OpenStandardOutput()
$utf8 = New-Object System.Text.UTF8Encoding $false
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' })[0]
function Await($op, $type) { $task = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); if (-not $task.Wait(5000)) { throw 'timed out' }; $task.Result }
function Emit($data) { $bytes = $utf8.GetBytes(($data | ConvertTo-Json -Compress) + [char]10); $stdout.Write($bytes, 0, $bytes.Length); $stdout.Flush() }
[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime] | Out-Null
[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties,Windows.Media.Control,ContentType=WindowsRuntime] | Out-Null
$managerType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]
$propertiesType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties]
$manager = Await ($managerType::RequestAsync()) ($managerType)

while ($null -ne ($line = [Console]::ReadLine())) {
    try {
        $parts = $line.Split(' ')
        $session = switch ($parts[0]) {
            'MusicControls' { $manager.GetCurrentSession() }
            'AppleMusicRichPresence' { $manager.GetSessions() | Where-Object { $_.SourceAppUserModelId -match 'applemusic|apple.music|itunes' } | Select-Object -First 1 }
            'YMusicSync' { $manager.GetSessions() | Where-Object { $_.SourceAppUserModelId -match 'yandex[. -]?music' } | Select-Object -First 1 }
            'SoundcloudRPC' { $manager.GetSessions() | Where-Object { $_.SourceAppUserModelId -match 'soundcloud' } | Select-Object -First 1 }
        }
        if ($null -eq $session) { Emit @{status='None'}; continue }
        $ok = switch ($parts[1]) {
            'previous' { Await ($session.TrySkipPreviousAsync()) ([bool]) }
            'toggle' { Await ($session.TryTogglePlayPauseAsync()) ([bool]) }
            'next' { Await ($session.TrySkipNextAsync()) ([bool]) }
            default { $true }
        }
        if (!$ok) { Emit @{status='Unsupported'}; continue }
        $properties = Await ($session.TryGetMediaPropertiesAsync()) ($propertiesType)
        Emit @{
            status = $session.GetPlaybackInfo().PlaybackStatus.ToString()
            name = $properties.Title
            artist = $properties.Artist
            album = $properties.AlbumTitle
        }
    } catch { Emit @{status='Error'} }
}
`;

export type App="MusicControls"|"AppleMusicRichPresence"|"YMusicSync"|"SoundcloudRPC";
export type Action="read"|"previous"|"toggle"|"next";
export type Track={status:string;name?:string;artist?:string;album?:string};
const apps=new Set(["MusicControls","AppleMusicRichPresence","YMusicSync","SoundcloudRPC"]);
const origins=new Set(["https://discord.com","https://canary.discord.com","https://ptb.discord.com"]);
function owner(event:IpcMainInvokeEvent,app:App){
    if(!apps.has(app)||event.sender.isDestroyed()||!event.senderFrame||event.senderFrame!==event.sender.mainFrame||
        !origins.has(new URL(event.senderFrame.url).origin)) throw Error("Invalid media request");
    return event.sender;
}
const workers=new Map<number,ReturnType<typeof start>>();
function start(sender:IpcMainInvokeEvent["sender"]){
    const child=spawn(POWERSHELL,["-NoProfile","-NonInteractive","-Command",HELPER_SCRIPT],{windowsHide:true});
    const pending=new Map<App,{resolve:(value:Track)=>void;reject:(e:Error)=>void}>();
    let timer:ReturnType<typeof setTimeout>;
    let closed=false;
    const lines=createInterface({input:child.stdout});
    function end(){
        if(closed)return;
        closed=true;
        clearTimeout(timer);
        sender.removeListener("destroyed",end);
        workers.delete(sender.id);
        lines.close();
        child.kill();
        for(const entry of pending.values()) entry.reject(Error("Media session ended"));
        pending.clear();
    }
    function deadline(ms:number){clearTimeout(timer);timer=setTimeout(end,ms);}
    sender.once("destroyed",end);
    child.once("error",end);
    child.once("exit",end);
    child.stdin.on("error",end);
    child.stderr.resume();
    lines.on("line",line=>{
        const app=pending.keys().next().value;
        if(!app)return end();
        const entry=pending.get(app)!;
        try{
            const value=JSON.parse(line);
            if(typeof value.status!=="string")return end();
            pending.delete(app);
            entry.resolve(value);
            deadline(pending.size?12000:15000);
        }catch{end();}
    });
    return {
        clients:new Set<App>(),end,
        run(app:App,action:Action){
            if(closed||pending.has(app))throw Error("Media session busy");
            if(!pending.size) deadline(12000);
            return new Promise<Track>((resolve,reject)=>{
                pending.set(app,{resolve,reject});
                child.stdin.write(app+" "+action+"\n");
            });
        }
    };
}
export function read(event:IpcMainInvokeEvent,app:App,action:Action){
    const sender=owner(event,app);
    if(process.platform!=="win32"||!RendererSettings.store.plugins?.[app]?.enabled||
        !(action==="read"||((app==="MusicControls"||app==="YMusicSync")&&["previous","next","toggle"].includes(action))))
        throw Error("Media control unavailable");
    let worker=workers.get(sender.id);
    if(!worker){worker=start(sender);workers.set(sender.id,worker);}
    worker.clients.add(app);
    return worker.run(app,action);
}
export function release(event:IpcMainInvokeEvent,app:App){
    const worker=workers.get(owner(event,app).id);
    if(worker?.clients.delete(app)&&!worker.clients.size) worker.end();
}
