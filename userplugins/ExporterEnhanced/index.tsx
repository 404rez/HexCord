// SPDX-License-Identifier: GPL-3.0-or-later
// Based on TestCord / ExporterEnhanced by TestCord contributors. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { saveFile } from "@utils/web";
import { Menu, MessageStore, showToast, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    names: { type: OptionType.BOOLEAN, description: "Include usernames in saved files.", default: true },
    newest: { type: OptionType.BOOLEAN, description: "Put newest messages first.", default: false }
});

const selected = new Set<string>();
let scope = "";
function clear() { scope = ""; selected.clear(); }
function field(text: string) {
    return '"' + (/^[\s\x00-\x20]*[=+\-@]/.test(text) ? "'" : "") + text.replaceAll('"', '""') + '"';
}
function exportSelection(id: string, format: string) {
    if (scope !== UserStore.getCurrentUser()?.id + ":" + id) return;
    const rows = MessageStore.getMessages(id)._array.filter(m => !m.blocked && m.state === "SENT" && selected.has(m.id));
    if (rows.length !== selected.size || !rows.length)
        return showToast({ text: "Some selected messages are unavailable. Clear the selection and try again." });
    if (settings.store.newest) rows.reverse();
    // Exporter by Nightcord and SirPhantom89. Export only the reviewed selection.
    if(format==="json"||format==="html"){
        const entries=rows.map(m=>({timestamp:m.timestamp.toISOString(),author:settings.store.names?m.author.username:undefined,content:m.content}));
        const escape=(s:string)=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
        const output=format==="json"?JSON.stringify(entries,null,2):
            '<!doctype html><meta charset="utf-8"><title>Selected messages</title><style>body{font:16px system-ui;max-width:48rem;margin:auto;padding:2rem}article{padding:1rem 0;border-bottom:1px solid #888}p{white-space:pre-wrap;overflow-wrap:anywhere}</style>'+
            entries.map(e=>"<article><time>"+escape(e.timestamp)+"</time> <b>"+escape(e.author??"")+"</b><p>"+escape(e.content)+"</p></article>").join("");
        saveFile(new File([output],"selection-"+id+"."+format,{type:format==="json"?"application/json":"text/html"}));
        return;
    }
    const lines = rows.map(m => {
        const stamp = m.timestamp.toISOString();
        const author = settings.store.names ? m.author.username : "";
        if (format === "csv") return [stamp, author, m.content].map(field).join(",");
        if (format === "md") return "**" + stamp + "** " + author.replace(/[\\*_]/g, "\\$&") + "\n\n    " + m.content.replace(/\r?\n/g, "\n    ");
        return "[" + stamp + "] " + author + "\n" + m.content;
    });
    if (format === "csv") lines.unshift("Timestamp,Author,Content");
    saveFile(new File([lines.join(format === "csv" ? "\r\n" : "\n\n")], "selection-" + id + "." + format,
        { type: format === "csv" ? "text/csv" : "text/plain" }));
}

export default definePlugin({
    name: "ExporterEnhanced",
    description: "Select loaded messages individually and save the selection as text, CSV or Markdown.",
    authors: [{ name: "TestCord contributors", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    stop: clear,
    flux: { LOGOUT: clear, CHANNEL_SELECT: clear, MESSAGE_DELETE({ id }) { selected.delete(id); } },
    contextMenus: {
        message(children, { message }) {
            if (!message || message.state !== "SENT" || message.blocked) return;
            const key = UserStore.getCurrentUser()?.id + ":" + message.channel_id;
            const count = key === scope ? selected.size : 0;
            const chosen = key === scope && selected.has(message.id);
            children.push(<Menu.MenuItem id="hc-select-export" label={"Export selection (" + count + ")"}>
                <Menu.MenuItem id="hc-select-item" label={chosen ? "Remove from selection" : "Select message"}
                    disabled={!chosen && count >= 200} action={() => {
                        if (scope !== key) { clear(); scope = key; }
                        if (chosen) selected.delete(message.id);
                        else if (selected.size < 200) selected.add(message.id);
                    }} />
                {count > 0 && ["txt", "csv", "md", "json", "html"].map(format =>
                    <Menu.MenuItem key={format} id={"hc-save-selection-" + format} label={"Save as " + format.toUpperCase()}
                        action={() => exportSelection(message.channel_id, format)} />)}
                {count > 0 && <Menu.MenuItem id="hc-clear-selection" label="Clear selection" action={clear} />}
            </Menu.MenuItem>);
        }
    }
});
