/*
 * Bytecord, an unofficial build of Vencord
 * Copyright (c) 2026 Bytecord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Lets other Bytecord users see your Larp. It's packed into a few invisible characters at the end of your About Me, so there
// is no server: whoever opens your profile gets your About Me from Discord anyway, and Bytecord reads the rest from it.
// Only you can write your own About Me, so nobody can do this to someone else's profile.

import { BADGE_GROUPS } from "./badges";
import type { LarpConnection } from "./connections";
import { FIRST_DAY } from "./dates";
import { CONNECTION_TYPES, linkFromName, robloxProfile } from "./links";

export interface SharedLarp {
    badges: string[];
    username?: string;
    /** YYYY-MM-DD */
    created?: string;
    connections: LarpConnection[];
    /** The day the badges were picked, for their dates */
    day?: number;
    /** Discord's numbers of the badges they hid, so their real ones don't show either */
    hidden?: number[];
}

/** The most characters Discord allows in an About Me. An invisible one counts as two. */
export const BIO_LIMIT = 190;

const MAX = { badges: 20, connections: 10, username: 32, name: 64 };
const DAY = 86_400_000;
/** Discord's badge numbers go up to 23 now */
const HIDDEN_BITS = 40;

// Invisible copies of the characters from space to ~
const INVISIBLE = 0xe0000;
const FIRST = 0x20;
const BASE = 95n;
const START = invisible("~b1");
const CODE = new RegExp(`${START}[\\u{e0020}-\\u{e007e}]+`, "gu");
const CHECK = 9973n;

function invisible(text: string) {
    return Array.from(text, c => String.fromCodePoint(INVISIBLE + c.charCodeAt(0))).join("");
}

/** Packs small numbers tightly. Each one is written with how many values it could have, and read back in the same order. */
class Writer {
    private parts: [value: number, size: number][] = [];

    add(value: number, size: number) {
        this.parts.push([value, size]);
    }

    /** Names are mostly small letters, so those take the least room */
    text(text: string) {
        const kind = ALPHABETS.findIndex(alphabet => [...text].every(c => alphabet.includes(c)));
        const alphabet = ALPHABETS[kind];
        const values = alphabet ? [...text].map(c => alphabet.indexOf(c)) : [...new TextEncoder().encode(text)];
        this.add(alphabet ? kind : ALPHABETS.length, ALPHABETS.length + 1);
        this.add(values.length, 256);
        for (const value of values) this.add(value, alphabet?.length ?? 256);
    }

    finish() {
        return this.parts.reduceRight((all, [value, size]) => all * BigInt(size) + BigInt(value), 0n);
    }
}

const ALPHABETS = [
    "abcdefghijklmnopqrstuvwxyz0123456789._-",
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._- "
];

class Reader {
    constructor(private left: bigint) { }

    next(size: number) {
        const value = Number(this.left % BigInt(size));
        this.left /= BigInt(size);
        return value;
    }

    text(max: number) {
        const alphabet = ALPHABETS[this.next(ALPHABETS.length + 1)];
        const values = Array.from({ length: this.next(256) }, () => this.next(alphabet?.length ?? 256));
        const text = alphabet ? values.map(value => alphabet[value]).join("") : new TextDecoder().decode(new Uint8Array(values));
        // Without characters that are invisible or turn text around
        return text.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, "").trim().slice(0, max);
    }
}

// A badge is its group and its place in it, so new ones have to go at the end.
const PER_GROUP = 32;
const BADGE_NUMBERS = new Map(BADGE_GROUPS.flatMap((group, i) => group.badges.map((badge, j) => [badge.id, i * PER_GROUP + j] as const)));

const robloxId = (link?: string) => Number(link?.match(/^https:\/\/www\.roblox\.com\/users\/(\d{1,15})\/profile$/)?.[1] ?? 0);

export function encode({ badges, username, created, connections, day, hidden }: SharedLarp) {
    const out = new Writer();

    const numbers = badges.flatMap(id => BADGE_NUMBERS.get(id) ?? []).slice(0, MAX.badges);
    out.add(numbers.length, MAX.badges + 1);
    for (const number of numbers) out.add(number, 512);

    out.text((username ?? "").slice(0, MAX.username));
    out.add(created ? Math.max(0, Math.round((Date.parse(created) - FIRST_DAY) / DAY) + 1) : 0, 16384);

    const shared = connections.filter(({ type }) => CONNECTION_TYPES.includes(type)).slice(0, MAX.connections);
    out.add(shared.length, MAX.connections + 1);
    for (const { type, name, link } of shared) {
        out.add(CONNECTION_TYPES.indexOf(type), 64);
        out.text(name.slice(0, MAX.name));
        if (type === "roblox") out.add(robloxId(link), 1e15);
    }
    // Reads as 0 in codes from before this was added
    out.add(day ?? 0, 16384);
    // One bit for each
    out.add([...new Set(hidden)].reduce((all, number) => number > 0 && number < HIDDEN_BITS ? all + 2 ** number : all, 0), 2 ** HIDDEN_BITS);

    const packed = out.finish();
    let rest = packed * CHECK + packed % CHECK;
    let code = "";
    for (; rest > 0n; rest /= BASE) code += String.fromCharCode(FIRST + Number(rest % BASE));
    return START + invisible(code || " ");
}

/** Anyone can put anything here, so every part is checked and links are only ever made by us. */
export function decode(code: string): SharedLarp | undefined {
    const digits = Array.from(code.slice(START.length), c => BigInt(c.codePointAt(0)! - INVISIBLE - FIRST));
    // Longer than any About Me
    if (!digits.length || digits.length > BIO_LIMIT) return;
    const all = digits.reduceRight((sum, digit) => sum * BASE + digit, 0n);
    const packed = all / CHECK;
    if (packed % CHECK !== all % CHECK) return;

    const from = new Reader(packed);
    const badges: string[] = [];
    const used = new Set<number>();
    for (let left = from.next(MAX.badges + 1); left > 0; left--) {
        const number = from.next(512);
        const at = Math.floor(number / PER_GROUP);
        const group = BADGE_GROUPS[at];
        const badge = group?.badges[number % PER_GROUP];
        if (!badge || badges.includes(badge.id) || group.pickOne && used.has(at)) continue;
        used.add(at);
        badges.push(badge.id);
    }

    const username = from.text(MAX.username) || undefined;
    const day = from.next(16384);
    const date = FIRST_DAY + (day - 1) * DAY;
    const created = day && date <= Date.now() ? new Date(date).toISOString().slice(0, 10) : undefined;

    const connections: LarpConnection[] = [];
    for (let left = from.next(MAX.connections + 1); left > 0; left--) {
        const type = CONNECTION_TYPES[from.next(64)];
        const name = from.text(MAX.name);
        const id = type === "roblox" ? from.next(1e15) : 0;
        if (!type || !name || connections.some(other => other.type === type && other.name === name)) continue;
        connections.push({ type, name, link: safeLink(type, name, id) });
    }
    const badgeDay = from.next(16384) || undefined;
    const bits = from.next(2 ** HIDDEN_BITS);
    const hidden = Array.from({ length: HIDDEN_BITS }, (_, number) => number).filter(number => Math.floor(bits / 2 ** number) % 2);
    return { badges, username, created, connections, day: badgeDay, hidden };
}

/** Only pages on the site itself. A website or a Mastodon server could be anywhere, so those never get a link. */
function safeLink(type: string, name: string, id: number) {
    if (type === "roblox") return id ? robloxProfile(id) : "";
    if (type === "domain" || type === "mastodon" || !/^[\w. -]+$/.test(name) || name.includes("..")) return "";
    return linkFromName(type, name);
}

export const findCode = (bio?: string | null) => bio?.match(CODE)?.at(-1);

export const withoutCode = (bio: string) => bio.replace(CODE, "").trimEnd();

/** The new About Me, or how many characters it is over the limit */
export function withCode(bio: string, code: string): string | number {
    const own = withoutCode(bio);
    const next = own ? `${own} ${code}` : code;
    return next.length > BIO_LIMIT ? next.length - BIO_LIMIT : next;
}

const cache = new Map<string, { code: string; larp?: SharedLarp; }>();

export function readShared(userId: string, bio?: string | null) {
    const code = findCode(bio);
    if (!code) return;
    let known = cache.get(userId);
    if (known?.code !== code) {
        known = { code, larp: decode(code) };
        if (cache.size > 500) cache.clear();
        cache.set(userId, known);
    }
    return known.larp;
}
