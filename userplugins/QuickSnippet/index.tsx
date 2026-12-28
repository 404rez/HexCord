// HexCord adaptation of OpenCord · src/testcordplugins/quickSnippet/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { isPluginEnabled } from "@api/PluginManager";
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { Menu, Modal, openModal, closeModal, showToast } from "@webpack/common";
const key="hc-css";
let generation=0, active=false;
let pending=false, previous:string|undefined, applied="";
export function snippet(text:string) {
    const css=text.match(/\x60{3}css\s*\n([\s\S]{1,8192}?)\x60{3}/i)?.[1]?.trim();
    if(!css || /@|\\|url\s*\(|image\s*\(|image-set\s*\(|\/\*|expression\s*\(/i.test(css)) return;
    return css;
}
async function apply(css?:string) {
    if(pending || !active) return;
    const token=generation;
    pending=true;
    try {
        const value=await VencordNative.quickCss.get();
        if(token!==generation) return;
        if(css){
            const sheet=new CSSStyleSheet();sheet.replaceSync(css);
            if(!sheet.cssRules.length) throw Error();
            const next=value+"\n\n/* HexCord snippet */\n"+css;
            await VencordNative.quickCss.set(next);
            if(token!==generation) return;
            previous=value;applied=next;
        }else{
            if(value!==applied || previous===undefined) return showToast({text:"QuickCSS changed or no undo available."});
            await VencordNative.quickCss.set(previous);
            if(token!==generation) return;
            previous=undefined;applied="";
        }
        showToast({text:"QuickCSS updated"});
    } catch {showToast({text:"Could not apply CSS.",variant:"critical"});}
    finally{pending=false;}
}

export default definePlugin({
    name: "QuickSnippet",
    description: "Review and append simple CSS snippets from fenced chat blocks to QuickCSS with a one-step undo.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    contextMenus:{ message(children,{message}){
        const css=snippet(message.content || "");
        if(!css) return;
        children.push(<Menu.MenuItem id={key} label="Review QuickCSS snippet" action={()=>{
            openModal(props=><Modal {...props} title="Review CSS">
                <p>Only add styles you trust. This persists in QuickCSS after disabling the plugin.</p>
                <pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{css}</pre>
                <Button onClick={()=>{props.onClose();void apply(css);}}>Append to QuickCSS</Button>
            </Modal>,{modalKey:key});
        }}/>);
    }},
    settingsAboutComponent:()=> !isPluginEnabled("QuickSnippet") ? <p>Enable the plugin to use these controls.</p> : <Button onClick={()=>apply()}>Undo last unchanged append</Button>,
    start(){active=true;},
    stop(){active=false;generation++;closeModal(key);previous=undefined;applied="";}
});
