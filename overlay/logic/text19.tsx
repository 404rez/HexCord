// SPDX-License-Identifier: GPL-3.0-or-later
// Source credits in text19.md. Copyright (c) 2024-2025 Vendicated and contributors, 2026 LaykaTheWuffinator.
import { copyWithToast } from "@utils/discord";
import { Menu, React, showToast } from "@webpack/common";
import { previewText, registerMessageTool } from "./messageTools";

type Tool = [string, (text: string, author: string) => string];
const small = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const tens = "zero ten twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const units = ["", "thousand", "million", "billion", "trillion"];

function spell(n: number): string {
    if (n < 20) return small[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? "-" + small[n % 10] : "");
    if (n < 1000) return small[Math.floor(n / 100)] + " hundred" + (n % 100 ? " " + spell(n % 100) : "");
    const words: string[] = [];
    for (let i = 0; n; i++, n = Math.floor(n / 1000)) {
        if (n % 1000) words.unshift((spell(n % 1000) + " " + units[i]).trim());
    }
    return words.join(" ");
}

function numbers(text: string): string {
    return text.replace(/(?<![\w.])(\\)?([nN])?(-?(?:\d{1,15}(?:\.\d{1,15})?|\.\d{1,15}))(;;)?(?!\w|\.\d)/g,
        (match, escape, prefix, value: string, end) => {
            if (!!prefix !== !!end) return match;
            if (escape) return match.slice(1);
            const [whole, fraction] = value.replace(/^-/, "").split(".");
            let result = (value.startsWith("-") ? "minus " : "") + spell(Number(whole));
            if (fraction) result += " point " + Array.from(fraction, n => small[Number(n)]).join(" ");
            return prefix === "N" ? result[0].toUpperCase() + result.slice(1) : result;
        });
}

function protectedParts(text: string, transform: (s: string) => string, reverse = false) {
    const parts = text.split(/(https?:\/\/\S+|<[^<>\n]{1,120}>|:[\w]+:|\x60+[^\x60]*\x60+|\[[^\]\n]{1,256}\]\([^\)\n]{1,2048}\))/gi);
    const changed = parts.map((part, i) => i % 2 ? part : transform(part));
    return (reverse ? changed.reverse() : changed).join("");
}

function actions(name: string, source: string): Tool[] {
    if (name === "FlipText") {
        const map = new Map<string, string>();
        for (const [, a, b] of source.matchAll(/^\s*["'](.)["']:\s*["'](.)["'],/gmu)) {
            map.set(a, b);
            map.set(b, a);
        }
        if (map.size < 62) throw Error("Incomplete flip table");
        const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
        return [["Flip upside down", text => protectedParts(text, part =>
            Array.from(segmenter.segment(part), ({ segment }) => map.get(segment) ?? segment).reverse().join(""), true)]];
    }
    if (name === "WrittenNumbers" && source.includes("globalSyntaxRegex") && source.includes("globalNumberRegex"))
        return [["Spell out numbers", text => protectedParts(text, numbers)]];
    if (name === "Decap" && source.includes("word.replace(re,")) {
        return [["Decapitalize", text => text.toUpperCase() === text ? text : protectedParts(text,
            part => part.replace(/(?<!\S)[A-Z][a-z']*[.,!?:;]*(?!\S)/g, word => word.toLowerCase()))]];
    }
    if (name === "SmartCapitalization") {
        const punctuation = source.match(/excludeEndSymbols:[^}]*default: "([^"]+)"/)?.[1];
        if (!punctuation) throw Error("Missing punctuation exclusions");
        return ["Capitalize lines", "Capitalize and punctuate lines"].map((label, periods) => [label, text => {
            if (text.includes("\x60\x60\x60")) return text;
            return text.split("\n").map(line => {
                if (!line.trim() || /^[!?./]/.test(line)) return line;
                const result = line.replace(/https?:\/\/\S+|\x60[^\x60]*\x60|\b[\w-]+\.\w{1,8}\b|(?:^|[?!.])\s*\p{Ll}/gu,
                    value => /^[?!.\s]*\p{Ll}$/u.test(value) ? value.toUpperCase() : value);
                if (!periods || punctuation.includes(result.trimEnd().slice(-1)) || /(?:https?:\/\/\S+|\x60)\s*$/.test(result)) return result;
                return result.trimEnd() + ".";
            }).join("\n");
        }]);
    }
    if (name === "SpeakSoftly") {
        const prefix = source.match(/const PREFIX = "(-# )"/)?.[1];
        if (prefix) return [["Subtext", text => text.includes("\x60\x60\x60") ? text :
            text.split("\n").map(line => !line.trim() || line.startsWith(prefix) ? line : prefix + line).join("\n")]];
    }
    if (name === "StupidText") {
        const odds = Array.from(source.matchAll(/if \(Math.random\(\) < (0\.\d+)\)/g), m => Number(m[1]));
        if (odds.length === 3) return [["Playful stutter", text => protectedParts(text, part => part.replace(/\S+/g, word => {
            let out = Math.random() < odds[0] ? Array.from(word)[0] + "-" + word.toLowerCase() : word;
            if (Math.random() < odds[1]) out += Math.random() < .5 ? "..." : "..";
            if (Math.random() < odds[2]) out += Math.random() < .5 ? "\\~" : "\\~\\~";
            return out;
        }))]];
    }
    if (name === "AttributedQuoter") {
        const marker = source.match(/map\(\(l\) => \x60(> )/)?.[1];
        if (marker) return [["Quote with author", (text, author) =>
            text.split("\n").map(line => marker + line).join("\n") + "\n— " + author + "\n"]];
    }
    if (name === "ChangeDiscordLink" && source.includes("discord.com/channels")) {
        return ["canary", "ptb"].map(host => ["Links for " + host.toUpperCase(), text =>
            text.replace(/(?<![\w./])https:\/\/(?:(?:ptb|canary)\.)?discord\.com\/channels\/(?=(?:@me|\d+)\/\d+)/gi,
                "https://" + host + ".discord.com/channels/")]);
    }
    if (name === "Meow") {
        const sounds = Array.from(source.matchAll(/const (meow|woof)Msgs = (\[[^\]]+\])/g));
        if (sounds.length === 2) return sounds.map(([, kind, list]) => {
            const words: string[] = JSON.parse(list);
            if (!Array.isArray(words) || !words.length || !words.every(w => /^[a-z]{1,20}$/.test(w))) throw Error("Invalid sounds");
            return ["Random " + kind, () => words[Math.floor(Math.random() * words.length)]];
        });
    }
    throw Error("Unsupported text tool or missing source data");
}

export function activateText19(name: string, source: string): () => void {
    const tools = actions(name, source);
    return registerMessageTool(name, (children, props) => {
        const msg = props?.message;
        const text = msg?.content;
        if (!msg?.id || msg.blocked || typeof text !== "string" || !text || text.length > 8000 || text.includes("||")) return;
        const author = msg.author?.globalName || msg.author?.global_name || msg.author?.username || "someone";
        children.push(<Menu.MenuItem id={"hc-text-" + name} label={name}>
            {tools.flatMap(([label, apply], i) => {
                let cached: string | undefined;
                const run = () => cached ??= apply(text, author);
                const key = "hc-" + name + "-" + i;
                return [
                    <Menu.MenuItem key={key} id={key} label={"Preview · " + label} action={() => previewText(name, msg.channel_id, msg.id, text, run())} />,
                    <Menu.MenuItem key={key + "-copy"} id={key + "-copy"} label={"Copy · " + label}
                        action={() => void copyWithToast(run()).catch(() => showToast({ text: "Clipboard unavailable" }))} />
                ];
            })}
        </Menu.MenuItem>);
    });
}
