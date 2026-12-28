// HexCord adaptation of TestCord · src/testcordplugins/SideBrowser/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Menu } from "@webpack/common";
import { links } from "../../prismdock/links12";
let enabled=false;
let panel: HTMLElement | undefined;
function close() { panel?.remove(); panel = undefined; }
function openPage(url:string) {
    if (!enabled) return;
    close();
    panel = document.createElement("aside");
    panel.style.cssText = "position:fixed;inset:50px 12px 12px auto;width:min(460px,85vw);max-width:90vw;min-width:220px;direction:rtl;resize:horizontal;overflow:auto;z-index:1002;background:var(--background-base-low,#202124);border:1px solid var(--border-subtle);border-radius:10px";
    const button = document.createElement("button");
    button.textContent = "Close · " + new URL(url).hostname;
    button.style.cssText = "padding:12px;color:var(--text-normal);cursor:pointer";
    button.onclick = close;
    const frame = document.createElement("iframe");
    frame.sandbox.value = "";
    frame.referrerPolicy = "no-referrer";
    frame.title = url;
    frame.style.cssText = "width:100%;height:calc(100% - 48px);background:white;border:0";
    frame.src = url;
    panel.append(button,frame);
    document.body.append(panel);
    button.focus();
}

export default definePlugin({
    name: "SideBrowser",
    description: "Open a linked HTTPS page in a resizable, script-free side panel from a message menu.",
    authors: [{ name: "Evi and sirphantom89", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    contextMenus: { message(children, { message }) {
        links(message.content || "").forEach((url,i)=>children.push(<Menu.MenuItem key={url} id={"hc-side-" + i}
            label={"Open in side panel · " + new URL(url).hostname} action={()=>openPage(url)}/>));
    } },
    start(){enabled=true;},stop(){enabled=false;close();}
});
