// SPDX-License-Identifier: GPL-3.0-or-later
// See text18.md for attribution. Downloaded scripts supply literal data only.
import { previewText, registerMessageTool } from "./messageTools";
import { copyWithToast } from "@utils/discord";
import { Menu, React, showToast } from "@webpack/common";

type Transform = (text: string) => string;
type Patch = Parameters<typeof registerMessageTool>[1];

function copy(text: string) {
    void copyWithToast(text).catch(() => showToast({ text: "Clipboard unavailable" }));
}

function faces(source: string): Patch {
    const groups = Object.entries(JSON.parse(source) as Record<string, string[]>);
    if (!groups.length || groups.some(([, list]) => !Array.isArray(list) || !list.length ||
        list.some(x => typeof x !== "string" || x.length > 200))) throw Error("Invalid kaomoji");
    return (children, props) => {
        if (!props?.message || props.message.blocked) return;
        children.push(<Menu.MenuItem id="hc-kaomoji" label="Copy random kaomoji">
            {groups.map(([category, list], i) =>
                <Menu.MenuItem key={category} id={"hc-face-" + i} label={category}
                    action={() => copy(list[Math.floor(Math.random() * list.length)].replace(/[_*`~<>@\\]/g, "\\$&"))} />)}
        </Menu.MenuItem>);
    };
}

function fractions(source: string): Transform {
    const glyphs = JSON.parse(source.match(/var fractions = (\{[^}]+\})/)?.[1] ?? "") as Record<string, string>;
    const digits = Array.from(source.matchAll(/^\s*\d: "(.)"/gm), m => m[1]);
    if (!glyphs["1/2"] || digits.length !== 20) throw Error("Invalid fraction table");
    return text => text.replace(/(?<![\w./])([+-]?\d{1,12})\/([+-]?\d{1,12})(?![\w/]|\.\d)/g, (all, a, b) => {
        if (!Number(b)) return all;
        const n = Math.abs(Number(a)), d = Math.abs(Number(b));
        let x = n, y = d;
        while (y) [x, y] = [y, x % y];
        const top = String(n / x), bottom = String(d / x);
        const sign = Number(a) / Number(b) < 0 ? "-" : "";
        if (bottom === "1") return sign + top;
        return sign + (glyphs[top + "/" + bottom] ??
            top.replace(/\d/g, c => digits[+c]) + "⁄" + bottom.replace(/\d/g, c => digits[10 + +c]));
    });
}

function portuguese(source: string): Transform {
    const table = source.split("const ACCENT_MAP:")[1]?.split("};")[0] ?? "";
    const words = new Map(Array.from(table.matchAll(/"([^"]+)": "([^"]+)"/g), m => [m[1], m[2]]));
    if (!words.has("voce")) throw Error("Invalid Portuguese dictionary");
    words.set("atraves", "através");
    return text => text.replace(/[\p{L}\p{M}]+/gu, word => {
        const result = words.get(word.toLowerCase());
        if (!result) return word;
        if (word === word.toUpperCase()) return result.toUpperCase();
        return word[0] === word[0].toUpperCase() ? result[0].toUpperCase() + result.slice(1) : result;
    });
}

function cartoon(source: string): Transform {
    const allow = new Set(source.match(/allowWords: "([^"]+)"/)?.[1].split("\\n"));
    const banned = source.match(/bannedWords: "([^"]+)"/)?.[1].split("\\n");
    const map = new Map(Array.from((source.match(/charMap: "([^"]+)"/)?.[1] ?? "").matchAll(/(.)=(.)/g), m => [m[1], m[2]]));
    const fallback = source.match(/fallbackSymbols: "([^"]+)"/)?.[1];
    if (!allow.size || !banned || !map.size || !fallback) throw Error("Invalid cartoon filter");
    return text => text.replace(/[a-z0-9]+/gi, token => {
        const word = token.toLowerCase();
        if (allow.has(word) || !banned.some(rule => rule.endsWith("*") ? word.includes(rule.slice(0, -1)) :
            rule.endsWith("^") ? word.startsWith(rule.slice(0, -1)) : word === rule)) return token;
        return Array.from(word, (c, i) => map.get(c) ?? fallback[i % fallback.length]).join("");
    });
}

// Match literal strings in order, preserving offsets even when Unicode casing would change length.
function literal(term: string, replacement: string, insensitive: boolean, whole: boolean): Transform {
    return text => {
        const haystack = insensitive ? text.replace(/[A-Z]/g, c => c.toLowerCase()) : text;
        let start = 0, output = "";
        for (let i = haystack.indexOf(term); i >= 0; i = haystack.indexOf(term, i + term.length)) {
            if (whole && (/\w/.test(text[i - 1] ?? "") || /\w/.test(text[i + term.length] ?? ""))) continue;
            output += text.slice(start, i) + replacement;
            start = i + term.length;
        }
        return output + text.slice(start);
    };
}

function typing(name: string, source: string): Transform {
    if (!source.includes("class " + name + " ")) throw Error("Typing rules mismatch");
    if (name === "GamzeeTypingQuirk" && source.includes("Alternating Caps")) {
        let upper = source.includes("let upper = true");
        return text => text.replace(/[a-z]/gi, ch => (upper = !upper) ? ch.toLowerCase() : ch.toUpperCase());
    }
    const rules: Transform[] = [];
    for (const [, pattern, flags, replacement] of source.matchAll(/regex: \/([^/\r\n]+)\/([gi]*),\s*replace: "([^"]*)"/g)) {
        if (pattern === "^") continue;
        const whole = pattern.startsWith("\\b");
        const key = pattern.replace(/\\b|[()]/g, "");
        const fold = flags.includes("i") || /^\[([a-z])\1\]$/i.test(key) && key[1] !== key[2];
        const terms = key === "[eE][eE]" ? ["ee"] : key.startsWith("[") ? [key[1]] : key.split("|");
        for (const term of terms) {
            if (!term) throw Error("Empty typing rule");
            rules.push(literal(fold ? term.toLowerCase() : term, replacement, fold || key === "[eE][eE]", whole));
        }
    }
    if (!rules.length) throw Error("Missing typing rules");
    if (name === "FeferiTypingQuirk") rules.push(s => s.replace(/E+/g, e => "-".repeat(Math.max(1, e.length - 1)) + "E"));
    return text => rules.reduce((out, rule) => rule(out), text);
}

function tool(name: string, source: string): Patch {
    if (name === "Kaomoji") return faces(source);
    const quirk = name.endsWith("TypingQuirk");
    const prefix = quirk ? source.match(/regex: \/\^\/,\s*replace: "([^"]+)"/)?.[1] ?? "" : "";
    const label = quirk ? name.replace("TypingQuirk", " typing") : name === "FixMessagePT" ?
        "Portuguese corrections" : name === "UnicodeFractions" ? "Unicode fractions" : "cartoon censoring";
    const prepare = () => {
        switch (name) {
            case "FixMessagePT": return portuguese(source);
            case "UnicodeFractions": return fractions(source);
            case "CartoonCussFilter": return cartoon(source);
            default:
                if (quirk) return typing(name, source);
                throw Error("Unknown text package");
        }
    };
    const run = prepare();
    return (children, props) => {
        const msg = props?.message;
        const text = msg?.content;
        if (msg?.blocked || typeof text !== "string" || !text || text.length > 8000) return;
        const transform = () => {
            const convert = name === "GamzeeTypingQuirk" ? prepare() : run;
            const parts = text.split(/((?:https?:\/\/|www\.)\S+|<[^<>\n]{1,100}>|:[a-z0-9_]+:|`[^`]*`)/gi);
            return prefix + parts.map((s, i) => i % 2 || !s ? s : convert(s)).join("");
        };
        children.push(<Menu.MenuItem id={"hc-copy-" + name} label={"Copy with " + label} action={() => copy(transform())} />);
        if (msg.id && !text.includes("||")) children.push(<Menu.MenuItem id={"hc-preview-" + name} label={"Preview " + label}
            action={() => previewText(name, msg.channel_id, msg.id, text, transform())} />);
    };
}

export function activateText18(name: string, source: string): () => void {
    const patch = tool(name, source);
    return registerMessageTool(name, patch);
}
