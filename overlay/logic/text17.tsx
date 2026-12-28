// SPDX-License-Identifier: GPL-3.0-or-later
// Community text adapters. Pinned upstream sources and author notices are in text17.json and text17.md.
// All source files are treated as data. No remote scripts, outbound messages or arbitrary patterns.
import { addContextMenuPatch, removeContextMenuPatch } from "@api/ContextMenu";
import { copyWithToast } from "@utils/discord";
import { Menu, React, showToast } from "@webpack/common";

type Patch = Parameters<typeof addContextMenuPatch>[1];
type Choice = [label: string, text: string];

function menu(nav: string, patch: Patch) {
    addContextMenuPatch(nav, patch);
    return () => removeContextMenuPatch(nav, patch);
}

function copy(text: string) {
    void copyWithToast(text).catch(() => showToast({ text: "Clipboard unavailable" }));
}

function messageMenu(id: string, title: string, choices: (content: string, timestamp: number) => Choice[]) {
    return menu("message", (children, props) => {
        const message = props?.message;
        if (!message || message.blocked) return;
        const text = typeof message.content === "string" ? message.content : "";
        const options = choices(text, Math.floor(Number(message.timestamp) / 1000));
        if (!options.length) return;
        const items = options.map(([label, output], i) =>
            <Menu.MenuItem key={i} id={id + "-" + i} label={label} action={() => copy(output)} />);
        children.push(options.length === 1 ? items[0] : <Menu.MenuItem id={id} label={title}>{items}</Menu.MenuItem>);
    });
}

function transform(name: string, title: string, convert: (s: string) => string) {
    return messageMenu(name, title, content => {
        if (!content || content.length > 8000) return [];
        const result = convert(content);
        return result !== content ? [[title, result]] : [];
    });
}

// Use the author's literal substitutions. A single pass avoids transforming generated digit emoji again.
function emoji(source: string) {
    const pairs = new Map<string, string>();
    for (const match of source.matchAll(/\.replace\(\/\\?(.)\/gm, "([^"]+)"\)/gu)) pairs.set(match[1], match[2]);
    if (pairs.size < 38) throw Error("Emoji mappings missing");
    return transform("hc-copy-emoji", "Copy as emoji text", text => Array.from(text, ch => {
        const out = pairs.get(ch.toLowerCase());
        return out ? pairs.get(out) ?? out : ch;
    }).join("").trimEnd());
}

function chemical(source: string) {
    const dict = JSON.parse(source.match(/let words = (\{[^\n]+\})/)?.[1] ?? "") as Record<string, string>;
    if (typeof dict.bacon !== "string") throw Error("Element dictionary missing");
    return transform("hc-copy-elements", "Copy as element names", text => text.replace(/\b[a-z]+\b/gi, word => {
        const key = word.toLowerCase();
        return Object.hasOwn(dict, key) ? dict[key].trim() : word;
    }));
}

function clocks(source: string, fromMessage: boolean) {
    const names = ["Short time", "Long time", "Short date", "Long date", "Date and time", "Weekday and time", "Relative"];
    const matches = fromMessage ? source.matchAll(/case '[a-z]+': char = "([tTdDfFR])"/gi) : source.matchAll(/prefix = '([tTdDfFR])'/g);
    const styles = Array.from(matches, m => m[1]);
    if (styles.join("") !== "tTdDfFR") throw Error("Timestamp format list missing");
    const title = fromMessage ? "Copy message timestamp" : "Copy with local times converted";
    return messageMenu(fromMessage ? "hc-message-clock" : "hc-inline-clock", title, (text, stamp) => {
        if (fromMessage && (!Number.isFinite(stamp) || stamp <= 0)) return [];
        const now = new Date();
        const results: Choice[] = [];
        for (const [i, style] of styles.entries()) {
            const formatted = fromMessage ? "<t:" + stamp + ":" + style + ">" :
                text.replace(/(?<![\w:/])(\d{1,2}):([0-5]\d)(?:[ ]?(am|pm))?(?![\w:])/gi, (whole, hour, minutes, suffix) => {
                    const h = Number(hour);
                    if (suffix ? h < 1 || h > 12 : h > 23) return whole;
                    const local = new Date(now);
                    local.setHours(suffix ? h % 12 + (suffix.toLowerCase() === "pm" ? 12 : 0) : h, Number(minutes), 0, 0);
                    return "<t:" + Math.floor(local.getTime() / 1000) + ":" + style + ">";
                });
            if (fromMessage || formatted !== text) results.push([names[i], formatted]);
        }
        return results;
    });
}

function video(source: string) {
    const prefix = source.match(/https:\/\/discordapp\.com\/channels\//)?.[0].replace("discordapp.com", "discord.com");
    if (!prefix) throw Error("Channel link format missing");
    return menu("channel-context", (children, props) => {
        const c = props?.channel;
        if (![2, 13].includes(c?.type) || !/^\d+$/.test(c.guild_id) || !/^\d+$/.test(c.id)) return;
        children.push(<Menu.MenuItem id="hc-video-link" label="Copy voice channel link"
            action={() => copy(prefix + c.guild_id + "/" + c.id)} />);
    });
}

function command(source: string) {
    const label = source.match(/label="([^"]+)"/)?.[1];
    if (!label) throw Error("Command action unavailable");
    let lastCommand: string | undefined;
    let captured = 0;
    const capture = (event: MouseEvent) => {
        lastCommand = undefined;
        if (!(event.target instanceof Element)) return;
        const bar = event.target.closest('[class*="commandName"],[class*="commandBar"],[class*="commandInfo"],[class*="command_" i],.name__84522');
        if (!bar) return;
        lastCommand = (bar.querySelector('[class*="name_"],[class*="commandName"]') ?? bar).textContent?.trim();
        captured = Date.now();
    };
    const remove = menu("dev-context", (children, props) => {
        const id = props?.id;
        if (!/^\d{15,22}$/.test(id)) return;
        const name = (props?.command?.name ?? (Date.now() - captured < 1000 ? lastCommand : undefined))?.replace(/^\//, "");
        if (!name || !/^[\p{L}\p{N}_-]{1,32}(?: [\p{L}\p{N}_-]{1,32}){0,2}$/u.test(name)) return;
        children.push(<Menu.MenuItem id="hc-copy-command-format" label={label} action={() => copy("</" + name + ":" + id + ">")} />);
    });
    document.addEventListener("contextmenu", capture, true);
    return () => {
        document.removeEventListener("contextmenu", capture, true);
        remove();
    };
}

function decorate(selector: string, styleContent: string, apply: (node: HTMLElement) => void, attribute: string, text: boolean) {
    const style = document.createElement("style");
    style.textContent = styleContent;
    const observer = new MutationObserver(changes => {
        const dirty = new Set<HTMLElement>();
        for (const change of changes) {
            const root = change.target instanceof Element ? change.target : change.target.parentElement;
            const parent = root?.closest<HTMLElement>(selector);
            if (parent) dirty.add(parent);
            for (const node of change.addedNodes) {
                if (!(node instanceof HTMLElement)) continue;
                if (node.matches(selector)) dirty.add(node);
                node.querySelectorAll<HTMLElement>(selector).forEach(el => dirty.add(el));
            }
        }
        dirty.forEach(apply);
    });
    document.querySelectorAll<HTMLElement>(selector).forEach(apply);
    document.head.append(style);
    observer.observe(document.body, { childList: true, subtree: true, characterData: text });
    return () => {
        observer.disconnect();
        style.remove();
        document.querySelectorAll("[" + attribute + "]").forEach(el => el.removeAttribute(attribute));
    };
}

function roulette(source: string) {
    const blur = Number(source.match(/default:\s*(\d+)/)?.[1]);
    if (blur < 20 || blur > 200 || !Number.isInteger(blur)) throw Error("Missing blur strength");
    const attr = "data-hc-roulette";
    const css = Array.from({ length: 24 }, (_, i) =>
        "[" + attr + '="' + i + '"][class*="hidden"] :is(img,video){filter:blur(' + blur +
        "px) saturate(3) hue-rotate(" + i * 15 + "deg)!important}").join("\n");
    return decorate('[class*="spoilerContent"]', css, el => {
        if (!el.hasAttribute(attr)) el.setAttribute(attr, String(Math.floor(Math.random() * 24)));
    }, attr, false);
}

function puzzle(source: string) {
    // Literal game names only. Don't compile external regular expressions.
    const lists = Array.from(source.matchAll(/\(\?:((?:wordle\||connections\|)[a-z| ]+)\)/g), m => m[1].split("|"));
    if (lists.length < 2) throw Error("Puzzle list missing");
    const [games, common] = lists;
    const attr = "data-hc-puzzle";
    return decorate('[id^="message-content-"]', "[" + attr + "]{display:none!important}", el => {
        const text = (el.textContent ?? "").toLowerCase();
        const icons = Array.from(el.querySelectorAll("img[alt]"), img => img.getAttribute("alt")).join("");
        const named = games.some(game => text.startsWith(game + " ")) && /\d/.test(text);
        const share = common.some(game => text.startsWith(game + " ")) && /#\s*\d+/.test(text);
        const squares = /[⬜⬛🟩🟨🟦🟥🟧🟪🟫🔲🔳◾◽]{3,}/u.test(text + icons);
        el.toggleAttribute(attr, named || share || squares);
    }, attr, true);
}

export function activateText(name: string, source: string): () => void {
    switch (name) {
        case "TextToEmoji": return emoji(source);
        case "ChemWords": return chemical(source);
        case "TimestampSender": return clocks(source, true);
        case "ReplaceTimestamps": return clocks(source, false);
        case "VideoLink": return video(source);
        case "CopyCommandFormat": return command(source);
        case "SpoilerRoulette": return roulette(source);
        case "WordleBlocker": return puzzle(source);
        default: throw Error("Unsupported text tool");
    }
}
