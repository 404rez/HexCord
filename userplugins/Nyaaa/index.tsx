/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { findOption, RequiredMessageOption, sendBotMessage } from "@api/Commands";

import { definePluginSettings } from "@api/Settings";

import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    faces: {
        type: OptionType.BOOLEAN,
        description: "Sprinkle cute faces like (>~<) through your messages.",
        default: true
    },
    tildes: {
        type: OptionType.BOOLEAN,
        description: "End messages with a cute wave like nyes~.",
        default: true
    },
    stutter: {
        type: OptionType.BOOLEAN,
        description: "Sometimes stutter the first word for extra nerves.",
        default: false
    }
});

const WORDS: Record<string, string> = {
    hello: "hewwo",
    hi: "hii",
    hey: "heyy",
    yes: "nyes",
    yeah: "nyeah",
    yep: "nyep",
    yup: "nyup",
    no: "nyoo",
    nope: "nyope",
    nah: "nyah",
    you: "nyu",
    your: "nyur",
    yours: "nyurs",
    "you're": "nyure",
    youre: "nyure",
    love: "wuv",
    loves: "wuvs",
    loved: "wuvved",
    like: "wike",
    likes: "wikes",
    liked: "wiked",
    cute: "kawaii",
    cat: "neko",
    cats: "nekos",
    dog: "doggo",
    dogs: "doggos",
    friend: "fwiend",
    friends: "fwiends",
    small: "smol",
    watch: "nyatch",
    watching: "nyatchin",
    watched: "nyatched",
    watches: "nyatches",
    eat: "nom",
    food: "nummies",
    play: "pway",
    playing: "pwayin",
    please: "pwease",
    sorry: "sowwy",
    thanks: "thankies",
    thank: "fank",
    what: "wat",
    this: "dis",
    that: "dat",
    the: "da",
    they: "dey",
    them: "dem",
    their: "deir",
    with: "wif",
    without: "wifout",
    for: "fur",
    have: "hab",
    my: "mya",
    me: "mew",
    good: "gud",
    morning: "mornin",
    night: "nyight",
    stop: "stawp",
    stupid: "baka",
    idiot: "baka",
    really: "weally",
    little: "wittle",
    ok: "oki",
    okay: "oki",
    bye: "baii",
    lol: "hehe"
};

const FACES = [
    "(>~<)",
    "(>ω<)",
    "(≧◡≦)",
    "(˶ᵔᵕᵔ˶)",
    "૮₍ ˶•⤙•˶ ₎ა",
    "(=^･ω･^=)",
    "(,,ฅωฅ,,)",
    "( •̀ ω •́ )",
    "(⁄ ⁄>⁄ ▽ ⁄<⁄ ⁄)",
    "(,,>﹏<,,)",
    "UwU",
    "OwO",
    "nya~",
    "(ᵔᴥᵔ)"
];

const HONORIFICS = ["chan", "kun", "sama", "senpai", "san", "tan", "chin"];

const CUTE_NAMES = ["Yuki", "Mochi", "Hana", "Sakura", "Kiki", "Mimi", "Momo", "Chibi", "Suki", "Rin", "Yuna", "Koko", "Pocky", "Neko", "Aiko", "Hoshi"];

const NAME_COMMAND = /^!name\b/i;
const NAME_SHORTHAND = /^!(\S+)$/;

const PROTECT = /(```[\s\S]*?```|`[^`\n]*`|https?:\/\/\S+|<[@#][^<>\s]*>|<a?:\w+:\d+>|<t:\d+[^<>]*>|:\w+:)/g;
const PROTECTED = /^(?:```[\s\S]*```|`[^`]*`|https?:\/\/\S+|<[@#][^<>\s]*>|<a?:\w+:\d+>|<t:\d+[^<>]*>|:\w+:)$/;
const WORD = /^[A-Za-z]+(?:'[A-Za-z]+)?$/;
const WORD_SPLIT = /(![A-Za-z0-9_]+~?|\b[A-Za-z]+(?:'[A-Za-z]+)?\b)/g;

function preserveCase(original: string, replacement: string): string {
    if (original.length > 1 && original === original.toUpperCase()) return replacement.toUpperCase();
    const first = original[0];
    if (first && first !== first.toLowerCase() && first === first.toUpperCase()) return replacement[0].toUpperCase() + replacement.slice(1);
    return replacement;
}

function phonetic(word: string): string {
    return word
        .replace(/th/g, "d")
        .replace(/[rl]/g, "w")
        .replace(/ove/g, "uv")
        .replace(/n([aeiou])/g, "ny$1")
        .replace(/ing$/, "in");
}

function nyaaifyWord(token: string): string {
    if (!WORD.test(token)) return token;
    const lower = token.toLowerCase();
    const mapped = Object.prototype.hasOwnProperty.call(WORDS, lower) ? WORDS[lower] : undefined;
    if (mapped) return preserveCase(token, mapped);
    return preserveCase(token, phonetic(lower));
}

function nyaaifyCore(text: string, stutter: boolean): string {
    let stutterRolled = !stutter;
    return text.split(PROTECT).map(part => {
        if (part === "" || PROTECTED.test(part)) return part;
        return part.split(WORD_SPLIT).map((token, idx, arr) => {
            if (token.startsWith("!")) {
                let prev = "";
                for (let j = idx - 1; j >= 0; j--) {
                    if (arr[j] !== "") {
                        prev = arr[j];
                        break;
                    }
                }
                if (!/(^|\s)$/.test(prev)) return token;
                stutterRolled = true;
                const base = token.slice(1).replace(/~$/, "");
                return `${base}-${HONORIFICS[Math.floor(Math.random() * HONORIFICS.length)]}~`;
            }
            if (!WORD.test(token)) return token;
            const out = nyaaifyWord(token);
            if (!stutterRolled) {
                stutterRolled = true;
                if (out.length >= 4 && /^[A-Za-z]/.test(out) && Math.random() < 0.15) return `${out[0]}-${out}`;
            }
            return out;
        }).join("");
    }).join("");
}

function pickFace(): string {
    return FACES[Math.floor(Math.random() * FACES.length)];
}

function makeName(content: string): string | null {
    let base: string | undefined;
    const command = content.match(NAME_COMMAND);
    if (command) {
        base = content.slice(command[0].length).trim().split(/\s+/)[0];
    } else {
        const shorthand = content.match(NAME_SHORTHAND);
        if (!shorthand) return null;
        base = shorthand[1];
    }
    const name = base || CUTE_NAMES[Math.floor(Math.random() * CUTE_NAMES.length)];
    const honorific = HONORIFICS[Math.floor(Math.random() * HONORIFICS.length)];
    const face = settings.store.faces ? ` ${pickFace()}` : "";
    return `${name}-${honorific}~${face}`;
}

function finishNyaa(text: string, faces: boolean, tildes: boolean): string {
    let out = text;
    if (tildes && /[^\s~]$/.test(out)) {
        const punct = out.match(/([!?.…]+)$/);
        if (punct && punct.index !== undefined) out = `${out.slice(0, punct.index)}~${punct[1]}`;
        else out += "~";
    }
    if (faces) {
        const endFace = pickFace();
        const sentence = out.match(/[!?.…]["')\]]? +/);
        if (sentence && sentence.index !== undefined && Math.random() < 0.4) {
            const at = sentence.index + sentence[0].trimEnd().length;
            out = `${out.slice(0, at)} ${pickFace()}${out.slice(at)}`;
        }
        if (out.length + endFace.length + 1 <= 2000) out += ` ${endFace}`;
    }
    return out;
}

export function nyaaify(input: string, opts: { faces: boolean; tildes: boolean; stutter: boolean; }): string {
    if (!input.trim()) return input;
    const core = nyaaifyCore(input, opts.stutter);
    const finished = finishNyaa(core, opts.faces, opts.tildes);
    if (finished.length > 2000) {
        const withoutFaces = finishNyaa(core, false, opts.tildes);
        if (withoutFaces.length <= 2000) return withoutFaces;
        return core;
    }
    return finished;
}

// Adapted for HexCord from TestCord / src/testcordplugins/nyaaa/index.tsx
export default definePlugin({
    name: "Nyaaa",
    description: "Transform /nyaaa text with playful spelling, optional faces, stutters and tildes.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Fun", "Chat", "Commands"],
    settings,
    dependencies: ["CommandsAPI"],
    commands: [{
        name: "nyaaa",
        description: "Transform text or use !name followed by a nickname.",
        options: [RequiredMessageOption],
        execute(opts, ctx) {
            const input = findOption(opts, "message", "");
            const content = makeName(input) ?? nyaaify(input, settings.store);
            if (content.length > 2000) {
                sendBotMessage(ctx.channel.id, { content: "Formatted text exceeds 2,000 characters." });
                return;
            }
            return { content };
        }
    }]
});
