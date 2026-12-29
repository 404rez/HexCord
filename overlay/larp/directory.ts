/*
 * Bytecord, an unofficial build of Vencord
 * Copyright (c) 2026 Bytecord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Discord keeps what it knows about badges in one place: the pop-up over a badge, the badge window and "Customise your badges"
// all read from it. This answers those reads with your picks filled in, so Discord draws them itself, with levels, dates,
// rarity and moving Nitro art. It's only what Discord shows. Nothing is written back or sent.

import * as DataStore from "@api/DataStore";

import { BADGE_GROUPS, LarpBadge, LarpBadgeGroup } from "./badges";
import { badgeDates } from "./dates";

interface Tier {
    key: string;
    name?: string;
    milestone_text?: string;
    owned?: boolean;
    rarity?: number;
    requirements?: { threshold?: number; }[];
    simple_icon_url?: string;
    simple_icon_raster_url?: string;
    complex_icon_static_url?: string;
    complex_icon_animated_url?: string;
}

/** The shape Discord's servers send */
export interface CatalogBadge {
    badge_id: number;
    name: string;
    description?: string;
    info_label?: string | null;
    rarity?: number;
    is_earnable?: boolean;
    owned?: boolean;
    hidden?: boolean;
    simple_icon_url?: string;
    simple_icon_raster_url?: string;
    complex_icon_static_url?: string;
    complex_icon_animated_url?: string;
    tiers?: Tier[] | null;
    current_tier?: string | null;
    next_tier?: string | null;
    obtained_at?: string | null;
    tier_obtained_at?: Record<string, string> | null;
    [other: string]: unknown;
}

/** Everything that decides how one person's badges look */
export interface Look {
    /** Our badge ids, in the order they show */
    badges: string[];
    /** Discord's badge numbers */
    order?: number[];
    hidden?: number[];
    /** Someone else's, so what they hid shouldn't be there at all */
    shared?: boolean;
    texts?: Record<string, string>;
    /** The day the badges were picked */
    day?: number;
    /** When the account seems to be made */
    created?: number;
}

/** Discord's number and its older text id for each badge. Active Developer has no number, so Discord has no window for it. */
const FLAT: Record<string, [number: number, id: string, text?: string]> = {
    "partnered-server-owner": [2, "partner"],
    "hypesquad-events": [4, "hypesquad"],
    "hypesquad-bravery": [5, "hypesquad_house_1"],
    "hypesquad-brilliance": [6, "hypesquad_house_2"],
    "hypesquad-balance": [7, "hypesquad_house_3"],
    "bug-hunter-level-1": [8, "bug_hunter_level_1"],
    "bug-hunter-level-2": [9, "bug_hunter_level_2"],
    "early-verified-bot-developer": [10, "verified_developer", "Built the foundation"],
    "early-supporter": [11, "early_supporter", "A Nitro original"],
    "legacy-username": [13, "legacy_username"],
    "completed-a-quest": [14, "quest_completed"],
    "orbs-apprentice": [16, "orb_profile_badge"]
};

const NITRO = 1;
const BOOSTER = 12;
const FAMILIES: Record<string, { number: number; name: string; id(place: number): string; }> = {
    "Nitro": { number: NITRO, name: "Nitro", id: place => ["premium", ...[1, 3, 6, 12, 24, 36, 60, 72].map(months => `premium_tenure_${months}_month_v2`)][place] },
    "Server boosting": { number: BOOSTER, name: "Server Booster", id: place => `guild_booster_lvl${place + 1}` },
    "Gifting": { number: 17, name: "Gifting", id: () => "gifting" },
    "Account age": { number: 18, name: "Account Age", id: () => "account_age" },
    "Streaming": { number: 19, name: "Streaming", id: () => "streaming" },
    "Game time": { number: 20, name: "Game Time", id: () => "game_time" },
    "Games played": { number: 21, name: "Game Variety", id: () => "game_variety" }
};

/** Badges you can only have one of */
const ONE_OF = [[5, 6, 7], [8, 9]];

interface Place { badge: LarpBadge; group: LarpBadgeGroup; place: number; number: number; id: string; }

const PLACES = new Map<string, Place>(BADGE_GROUPS.flatMap(group => group.badges.flatMap((badge, place) => {
    const family = FAMILIES[group.title];
    const [number, id] = family ? [family.number, family.id(place)] : FLAT[badge.id] ?? [];
    return number && id ? [[badge.id, { badge, group, place, number, id }] as const] : [];
})));

/** Discord's number for one of its own profile badges */
const NUMBERS = new Map<string, number>([
    ...[...PLACES.values()].map(place => [place.id, place.number] as const),
    ["staff", 22], ["staff_hidden", 22], ["staff_personal", 22], ["certified_moderator", 3], ["april_fools_2026", 15], ["orb_profile", 16], ["orb_void", 23]
]);

/** Levels may have their own id, like "account_age_5" */
const numberOf = (id: string) => NUMBERS.get(id) ?? Object.values(FAMILIES).find(family => id.startsWith(`${family.id(0)}_`))?.number;

export const inDirectory = (badgeId: string) => PLACES.has(badgeId);

const placesOf = (look: Look) => look.badges.flatMap(id => PLACES.get(id) ?? []);

const replaces = (place: Place, number: number) =>
    place.number === number || ONE_OF.some(set => set.includes(place.number) && set.includes(number));

// ---- What Discord has told us about badges you don't have yourself

const STORE_KEY = "Bytecord_badgeCatalog";
/** Only what's the same for everyone. The rest is about the person it came from. */
const GENERAL = ["badge_id", "name", "description", "rarity", "is_earnable", "simple_icon_url", "simple_icon_raster_url", "complex_icon_static_url", "complex_icon_animated_url"] as const;
const GENERAL_TIER = ["key", "name", "milestone_text", "rarity", "requirements", "simple_icon_url", "simple_icon_raster_url", "complex_icon_static_url", "complex_icon_animated_url"] as const;

const only = <T extends object>(from: T, keys: readonly (keyof T)[]) => Object.fromEntries(keys.filter(key => from[key] != null).map(key => [key, from[key]])) as Partial<T>;

let learned: Record<number, CatalogBadge> = {};
let version = 0;

export async function loadLearned() {
    learned = { ...await DataStore.get(STORE_KEY), ...learned };
    version++;
}

/** Discord sends these with the profiles you open. True when there was something new. */
export function learn(badges: CatalogBadge[]) {
    let changed = false;
    for (const badge of badges) {
        if (typeof badge?.badge_id !== "number") continue;
        const next = only(badge, GENERAL) as CatalogBadge;
        next.tiers = (badge.tiers ?? []).map(tier => only(tier, GENERAL_TIER) as Tier);
        // A line without levels is the same for everyone
        const text = !next.tiers.length && badge.info_label || learned[badge.badge_id]?.info_label;
        if (text) next.info_label = text;
        if (JSON.stringify(next) === JSON.stringify(learned[badge.badge_id])) continue;
        learned[badge.badge_id] = next;
        changed = true;
    }
    if (changed) {
        version++;
        DataStore.set(STORE_KEY, learned);
    }
    return changed;
}

/** Discord's own line under a badge, when it's known */
export function officialText(badgeId: string) {
    const place = PLACES.get(badgeId);
    if (!place) return;
    return (place.group.title in FAMILIES ? undefined : learned[place.number]?.info_label) ?? FLAT[badgeId]?.[2];
}

// ---- Filling in one badge

function numericDate(time: number) {
    const locale = document.documentElement.lang || navigator.language || "en-GB";
    const day = "2-digit" as const;
    try {
        return new Intl.DateTimeFormat(locale, locale === "en-US" ? { month: "numeric", day: "numeric", year: day } : { day, month: day, year: "numeric" }).format(time);
    } catch {
        return new Date(time).toLocaleDateString();
    }
}

/** "Gold Nitro (6 months)", "Seed: 1 year" and "Server boosting for 3 months" */
function nameParts({ name }: LarpBadge) {
    const [, level, milestone] = name.match(/^(\w+)(?:: | Nitro \()([^)]+)/) ?? [];
    return { level, milestone: milestone ?? name.match(/ for (.+)$/)?.[1] };
}

/** Until Discord has sent the real ones */
function ownTiers({ group, number }: Place): Tier[] {
    return group.badges.map((badge, i) => {
        const { level, milestone } = nameParts(badge);
        const image = badge.largeIcon ?? badge.icon;
        return {
            key: `larp-${i}`, name: level ?? (number === NITRO ? "Starter" : milestone), milestone_text: level ? milestone : undefined,
            simple_icon_url: badge.icon, simple_icon_raster_url: badge.icon, complex_icon_static_url: image, requirements: []
        };
    });
}

function tierIndex(tiers: Tier[], { badge, group, place }: Place) {
    const { level } = nameParts(badge);
    const named = level ? tiers.findIndex(tier => tier.name?.toLowerCase().endsWith(level.toLowerCase()) || tier.key.toLowerCase() === level.toLowerCase()) : -1;
    if (named >= 0) return named;
    if (tiers.length === group.badges.length) return place;
    // Nitro without a level
    return tiers.length ? Math.min(place, tiers.length - 1) : -1;
}

function fill(userId: string, place: Place, real: CatalogBadge | undefined, look: Look): CatalogBadge {
    const { badge, group, number } = place;
    const family = FAMILIES[group.title];
    const known = learned[number];
    const base = real?.tiers?.length || !known?.tiers?.length ? real ?? known : { ...real, ...known };
    const tiers = family ? base?.tiers?.length ? base.tiers : ownTiers(place) : [];
    const index = family ? tierIndex(tiers, place) : -1;
    const tier = tiers[index];
    const next = tiers[index + 1];

    const { since, unlocked } = badgeDates(userId, badge.id, look.day, look.created);
    const iso = (time: number) => new Date(time).toISOString();
    const image = badge.largeIcon ?? badge.icon;
    const text = look.texts?.[badge.id]?.trim();

    let label = text || (family ? tier?.milestone_text : real?.info_label ?? known?.info_label ?? FLAT[badge.id]?.[2]);
    if (!text && number === NITRO) label = `Subscriber since ${numericDate(since)}`;
    if (!text && number === BOOSTER) label = `Boosting since ${numericDate(since)}`;

    const goal = next?.requirements?.[0]?.threshold;
    const floor = tier?.requirements?.[0]?.threshold ?? 0;
    // Anywhere on the way to the next level, but always the same place
    const part = 0.1 + since % 1000 / 1250;

    return {
        description: badge.name,
        is_earnable: false,
        ...base,
        // Discord's own picture where it has one. Levels bring their own.
        simple_icon_url: tier?.simple_icon_url ?? base?.simple_icon_url ?? badge.icon,
        simple_icon_raster_url: tier?.simple_icon_raster_url ?? base?.simple_icon_raster_url ?? badge.icon,
        complex_icon_static_url: tier?.complex_icon_static_url ?? base?.complex_icon_static_url ?? image,
        complex_icon_animated_url: tier ? tier.complex_icon_animated_url : base?.complex_icon_animated_url,
        badge_id: number,
        name: base?.name ?? family?.name ?? badge.name,
        info_label: label,
        owned: true,
        hidden: !!look.hidden?.includes(number),
        has_updates: false,
        previous_acked_tier: null,
        stats: undefined,
        tiers: tiers.map((other, i) => ({ ...other, owned: i <= index })),
        current_tier: tier?.key ?? null,
        next_tier: next?.key ?? null,
        obtained_at: iso(since),
        tier_obtained_at: tier ? { [tier.key]: iso(unlocked) } : null,
        progress: next && goal ? [{ current: floor + (goal - floor) * part, threshold: goal, floor, progress_helper_text: next.name ? `Next: ${next.name}` : undefined }] : undefined
    };
}

// Discord compares these by reference, so the same input has to give back the same object
const filled = new Map<string, { real?: CatalogBadge; look: string; value: CatalogBadge; }>();

function fillCached(userId: string, place: Place, real: CatalogBadge | undefined, look: Look) {
    const key = `${userId}:${place.number}`;
    const id = `${version}|${place.badge.id}|${look.day}|${look.created}|${look.texts?.[place.badge.id] ?? ""}|${look.hidden?.includes(place.number)}`;
    let known = filled.get(key);
    if (!known || known.real !== real || known.look !== id) {
        known = { real, look: id, value: fill(userId, place, real, look) };
        if (filled.size > 400) filled.clear();
        filled.set(key, known);
    }
    return known.value;
}

const hiddenReal = new WeakMap<CatalogBadge, CatalogBadge>();

/** Your own badges that you didn't replace can be hidden here too */
function withHidden(badge: CatalogBadge, look: Look) {
    if (!look.hidden || look.shared) return badge;
    const hidden = look.hidden.includes(badge.badge_id);
    if (hidden === !!badge.hidden) return badge;
    let copy = hiddenReal.get(badge);
    if (!copy) hiddenReal.set(badge, copy = { ...badge, hidden });
    return copy;
}

/** Sorts by the order you dragged them into. Your picks come first otherwise. */
function sorted<T>(items: T[], look: Look, badgeNumber: (item: T) => number | undefined) {
    const order = [...look.order ?? [], ...placesOf(look).map(place => place.number)];
    const rank = (item: T) => {
        const number = badgeNumber(item);
        // Discord always keeps its own staff badge in front
        if (number === 22) return -1;
        const at = number === undefined ? -1 : order.indexOf(number);
        return at < 0 ? order.length : at;
    };
    return items.map((item, i) => ({ item, i, at: rank(item) })).sort((a, b) => a.at - b.at || a.i - b.i).map(({ item }) => item);
}

/** Every badge Discord knows for this person */
export function fillAll(userId: string, real: CatalogBadge[], look: Look) {
    const places = placesOf(look);
    const others = real.filter(badge => !places.some(place => replaces(place, badge.badge_id)) && !(look.shared && look.hidden?.includes(badge.badge_id))).map(badge => withHidden(badge, look));
    const mine = places.map(place => fillCached(userId, place, real.find(badge => badge.badge_id === place.number), look));
    return sorted([...mine, ...others], look, badge => badge.badge_id);
}

export function fillOne(userId: string, number: number, real: CatalogBadge | undefined, look: Look) {
    const place = placesOf(look).find(place => place.number === number);
    return place ? fillCached(userId, place, real, look) : real && withHidden(real, look);
}

interface RowBadge { id: string; icon?: string; iconSrc?: string; description?: string; }

/** The small row of badges on a profile */
export function fillRow(badges: RowBadge[], look: Look) {
    const places = placesOf(look);
    const others = badges.filter(({ id }) => {
        const number = numberOf(id);
        return number === undefined || !places.some(place => replaces(place, number)) && !look.hidden?.includes(number);
    });
    const mine = places.filter(place => !look.hidden?.includes(place.number)).map(({ id, badge }) => ({ id, icon: id, iconSrc: badge.icon, description: badge.name }));
    return sorted<RowBadge>([...mine, ...others], look, badge => numberOf(badge.id));
}

/** Puts our own list in the order you dragged Discord's into */
export function reorder(badges: string[], order: number[]) {
    const rank = (id: string) => {
        const at = order.indexOf(PLACES.get(id)?.number ?? -1);
        return at < 0 ? order.length : at;
    };
    return [...badges].sort((a, b) => rank(a) - rank(b));
}

export const withoutHidden = (badges: string[], hidden: number[] = []) => badges.filter(id => !hidden.includes(PLACES.get(id)?.number ?? -1));



export const badgeNumber = (id: string) => PLACES.get(id)?.number;
