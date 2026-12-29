/*
 * Bytecord, an unofficial build of Vencord
 * Copyright (c) 2026 Bytecord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Every Larp badge gets dates that make sense for it: Gold Nitro started 6 to 12 months ago, Early Supporter is from before
// October 2018, and so on. They're made from the user's id, down to the millisecond, so everyone gets their own and it never
// changes between restarts. Another Bytecord user works out the same dates for you, so sharing doesn't have to send them.

import { BADGE_GROUPS } from "./badges";

const DAY = 86_400_000;
const MONTH = 30.44 * DAY;
const YEAR = 365.25 * DAY;
const DISCORD_EPOCH = 1_420_070_400_000;
export const FIRST_DAY = Date.parse("2015-05-13");

/** For Larps shared before badges had dates */
const DEFAULT_DAY = 4248;

const at = (date: string) => Date.parse(date);

/** When you could get the badges without levels */
const ONCE: Record<string, [from: number, to?: number]> = {
    "partnered-server-owner": [at("2017-06-01"), at("2023-09-01")],
    "hypesquad-events": [at("2018-02-01"), at("2022-09-01")],
    "hypesquad-bravery": [at("2018-08-10"), at("2024-09-01")],
    "hypesquad-brilliance": [at("2018-08-10"), at("2024-09-01")],
    "hypesquad-balance": [at("2018-08-10"), at("2024-09-01")],
    "bug-hunter-level-1": [at("2017-06-01")],
    "bug-hunter-level-2": [at("2019-11-01")],
    "early-supporter": [at("2017-01-23"), at("2018-10-10")],
    "early-verified-bot-developer": [at("2020-04-10"), at("2020-08-19")],
    "active-developer": [at("2022-08-10"), at("2025-06-01")],
    "completed-a-quest": [at("2024-04-01")],
    "legacy-username": [at("2023-05-03"), at("2024-03-04")],
    "orbs-apprentice": [at("2025-05-15")],
};

/** The months each level takes. The last one has no end. */
const MONTHS: Record<string, { from: number; steps: number[]; }> = {
    "Nitro": { from: at("2017-01-23"), steps: [0, 1, 3, 6, 12, 24, 36, 60, 72] },
    "Server boosting": { from: at("2019-06-04"), steps: [1, 2, 3, 6, 9, 12, 15, 18, 24] }
};

/** The same text always gives the same number between 0 and 1. It has 53 bits, so two people never end up with the same one. */
function fraction(text: string) {
    let a = 0xdeadbeef;
    let b = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) {
        const c = text.charCodeAt(i);
        a = Math.imul(a ^ c, 2654435761);
        b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909);
    b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)) / 9007199254740992;
}

export const today = () => Math.floor((Date.now() - FIRST_DAY) / DAY);

export function accountCreated(userId: string) {
    try {
        return Number(BigInt(userId) >> 22n) + DISCORD_EPOCH;
    } catch {
        return FIRST_DAY;
    }
}

export interface BadgeDates {
    /** When Nitro or boosting started. The same as `unlocked` for other badges. */
    since: number;
    /** When this level was reached */
    unlocked: number;
}

/**
 * @param day The day the badges were picked, so the dates stay the same afterwards
 * @param created When the account seems to be made
 */
export function badgeDates(userId: string, badgeId: string, day = DEFAULT_DAY, created = accountCreated(userId)): BadgeDates {
    const now = Math.min(Date.now(), FIRST_DAY + (day || DEFAULT_DAY) * DAY);
    const group = BADGE_GROUPS.find(group => group.badges.some(badge => badge.id === badgeId));
    const place = group?.badges.findIndex(badge => badge.id === badgeId) ?? 0;

    const pick = (from: number, to: number) => {
        // Nothing is older than the account, unless the badge itself has to be
        if (created > from && created < to) from = created;
        return Math.floor(from + fraction(`${userId}:${badgeId}`) * (to - from));
    };

    const months = MONTHS[group?.title ?? ""];
    if (months) {
        const step = months.steps[place];
        const next = months.steps[place + 1];
        const since = pick(next === undefined ? months.from : now - next * MONTH + DAY, now - step * MONTH);
        const unlocked = new Date(since);
        unlocked.setUTCMonth(unlocked.getUTCMonth() + step);
        return { since, unlocked: Math.min(unlocked.getTime(), now) };
    }

    let from = now - 200 * DAY;
    let to = now;
    if (group?.title === "Account age") {
        // The birthday that unlocked it, when the account really is that old
        const birthday = new Date(created);
        birthday.setUTCFullYear(birthday.getUTCFullYear() + place + 1);
        if (birthday.getTime() <= now) return { since: birthday.getTime(), unlocked: birthday.getTime() };
        from = now - YEAR;
    }
    const once = ONCE[badgeId];
    if (once) [from, to = now] = once;
    const date = pick(from, to);
    return { since: date, unlocked: date };
}
