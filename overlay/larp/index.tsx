/*
 * Bytecord, an unofficial build of Vencord
 * Copyright (c) 2026 Bytecord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Everything here changes what YOU see on YOUR OWN profile. Two things go online, and only when you use them:
// - A Roblox username you type is looked up at Roblox, to link to its profile (native.ts).
// - "Share my Larp" puts hidden text in your About Me, so other Bytecord users see it too (share.ts, sharing.tsx).
// You only see other people's Larp after you said yes to it, so nobody takes a made-up profile for a real one.
// Right-clicking them still shows their real username.

import "./styles.css";
import "../../hexcord/larp.css";
import { get, set } from "@api/DataStore";
import type { IconProps } from "@utils/types";
import { tabIcons, type TabIcon } from "../../hexcord/tabIcons";
import { iconFor, migrate } from "./migration";

import { addProfileBadge, ProfileBadge, removeProfileBadge } from "@api/Badges";
import { NavContextMenuPatchCallback } from "@api/ContextMenu";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import ErrorBoundary from "@components/ErrorBoundary";
import { Heading } from "@components/Heading";
import { PencilIcon } from "@components/Icons";
import { Paragraph } from "@components/Paragraph";
import { openPluginModal } from "@components/settings/tabs/plugins/PluginModal";
import { emptyOverride, getUserOverride, saveUserOverride } from "@plugins/editUsers/data";
import { classNameFactory } from "@utils/css";
import { confirmAction, copyWithToast } from "@utils/discord";
import { Logger } from "@utils/Logger";
import { LazyComponent } from "@utils/react";
import definePlugin, { OptionType } from "@utils/types";
import { ConnectedAccount, User } from "@vencord/discord-types";
import { findStoreLazy } from "@webpack";
import { AuthenticationStore, Menu, React, showToast, TextInput, Tooltip, useMemo, useRef, UserProfileStore, UserStore, useState, useStateFromStores } from "@webpack/common";

import { AccountEditor, avatarOf, LarpAccount, toMenuUser } from "./accounts";
import { hookAvatars, setLarpAvatar, unhookAvatars } from "./avatars";
import { ALL_BADGES, BADGE_GROUPS, LarpBadge, LarpBadgeGroup } from "./badges";
import { ConnectionEditor, LarpConnection, toAccount } from "./connections";
import { accountCreated, today } from "./dates";
import { CatalogBadge, fillAll, fillOne, fillRow, inDirectory, learn, loadLearned, Look, officialText, reorder, withoutHidden } from "./directory";
import { findLink } from "./links";
import { NameSwapper } from "./names";
import { encode, findCode, readShared } from "./share";
import { GONE, saveCode, ShareBox } from "./sharing";

const cl = classNameFactory("vc-larp-");
const logger = new Logger("Larp");

/** The oldest date that makes sense: the day Discord came out */
const DISCORD_LAUNCH = "2015-05-13";

/** One empty list for every setting, so an empty one never counts as a change */
const NOTHING: never[] = [];
const NO_TEXTS: Record<string, string> = {};

const pluginSettings = definePluginSettings({
    editor: {
        type: OptionType.COMPONENT,
        component: ErrorBoundary.wrap(Editor, { noop: false })
    }
});

type Saved = {
    enabled?: boolean;
    tabName?: string;
    tabIcon?: TabIcon;
    tagline?: string;
    pronouns?: string;
    displayName?: string;
    username?: string;
    /** YYYY-MM-DD */
    created?: string;
    badges?: string[];
    /** Your own lines under badges */
    badgeText?: Record<string, string>;
    /** Discord's numbers, in the order you dragged the badges into */
    badgeOrder?: number[];
    /** Discord's numbers of the badges you hid */
    hiddenBadges?: number[];
    /** The day the badges were picked. Their dates are made from it. */
    badgeDay?: number;
    connections?: LarpConnection[];
    accounts?: LarpAccount[];
    /** The made-up account you switched to */
    activeAccount?: string;
    /** What's in your About Me right now, for other Bytecord users */
    shared?: string;
    /** Whether you want to see what others share. Not set until you've been asked. */
    showLarp?: boolean;
    /** What EditUsers had saved before this plugin set the display name */
    applied?: { userId: string; previous: string; };
};

// The store is missing for a moment while Discord starts. CONNECTION_OPEN tries again after that.
const myId = () => AuthenticationStore?.getId();
const isMe = (userId?: string) => !!userId && userId === myId();

// One immutable snapshot per edit. Serialize writes so a delayed write cannot
// replace a later edit, and bind each pending save to its original account.
let owner = "";
let profile: Saved = {};
let ready = false;
let error = "";
let revision = 0;
let generation = 0;
let started = false;
let writes = Promise.resolve();
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
    listeners.add(fn);
    return () => { listeners.delete(fn); };
}
function redraw() {
    revision++;
    listeners.forEach(fn => fn());
}
function useProfile() {
    React.useSyncExternalStore(subscribe, () => revision);
}
const keyFor = (id: string) => "hexcord.larp.v2." + id;
function update(changes: Partial<Saved>) {
    if (!ready || !owner || owner !== myId()) return;
    const id = owner;
    const before = larpTitle();
    const next = profile = { ...profile, ...changes };
    const keys = Object.keys(changes);
    error = "";
    writes = writes.then(() => set(keyFor(id), next)).catch(e => {
        logger.error("Could not save Larp", e);
        if (owner === id) { error = "Could not save your changes. Try again."; redraw(); }
    });
    running = started && !!next.enabled;
    redraw();
    if ("tabName" in changes) refreshSettingsTitle(before);
    if ("enabled" in changes || IDENTITY.some(k => keys.includes(k))) applyIdentity();
    if (changes.enabled) void addMissingLinks();
    if ("enabled" in changes || BADGE_SETTINGS.some(k => keys.includes(k))) refreshBadges();
    if ("enabled" in changes || SHARED_SETTINGS.some(k => keys.includes(k))) syncShared();
}
const settings = {
    get plain() { return profile; },
    store: new Proxy({} as Saved, {
        set(_, key, value) { update({ [key]: value }); return true; }
    }),
    use(_keys: readonly (keyof Saved)[]) { useProfile(); }
};
async function loadAccount() {
    const id = myId() ?? "";
    const ticket = ++generation;
    const previous = larpTitle();
    clearTimeout(syncTimer);
    running = false;
    if (owner) setLarpAvatar(owner);
    swapper.stop();
    restoreDisplayName();
    owner = id;
    ready = false;
    error = "";
    profile = {};
    redraw();
    if (!id) return;
    try {
        await writes;
        const saved = await get<Saved>(keyFor(id)) ?? migrate(await get<Parameters<typeof migrate>[0]>("hexcord.larp.v1." + id));
        if (ticket !== generation || id !== myId() || !started) return;
        profile = saved;
        ready = true;
        running = !!profile.enabled;
        refreshSettingsTitle(previous);
        redraw();
        applyIdentity();
        refreshBadges();
        if (running) { void addMissingLinks(); syncShared(30_000); }
    } catch (e) {
        if (ticket !== generation) return;
        logger.error("Could not load Larp", e);
        error = "Could not load your settings.";
        redraw();
    }
}

function useSaved<K extends keyof Saved>(key: K, empty: NonNullable<Saved[K]>) {
    useProfile();
    const id = owner;
    return [profile[key] ?? empty, (value: NonNullable<Saved[K]>) => {
        if (id === owner) settings.store[key] = value;
    }] as const;
}

const activeAccount = () => {
    if (!running) return;
    const { accounts, activeAccount: id } = settings.plain;
    return id ? accounts?.find(account => account.id === id) : undefined;
};

/** Who you look like right now: the account you switched to, or your own Larp profile */
function identity() {
    const account = activeAccount();
    const username = (account ?? settings.plain).username?.trim().replace(/^@+/, "");
    const displayName = (account ? account.name.trim() || username : settings.plain.displayName)?.trim();
    return { username, displayName };
}

/** The display name goes through EditUsers, which already changes names everywhere in Discord. */
let overridden: Saved["applied"];
function restoreDisplayName() {
    if (!overridden) return;
    const { userId, previous } = overridden;
    overridden = undefined;
    saveUserOverride(userId, { ...emptyOverride, ...getUserOverride(userId), username: previous });
    if (owner === userId && ready) settings.store.applied = undefined;
}
function applyDisplayName(name = running ? identity().displayName : "") {
    const id = myId();
    if (!id || !ready) return;
    overridden ??= profile.applied;
    if (overridden && (overridden.userId !== id || !name)) restoreDisplayName();
    if (!name) return;
    const current = { ...emptyOverride, ...getUserOverride(id) };
    if (!overridden) {
        overridden = { userId: id, previous: current.username };
        settings.store.applied = overridden;
    }
    if (current.username !== name) saveUserOverride(id, { ...current, username: name });
}

function applyIdentity() {
    const account = activeAccount();
    const userId = myId();
    if (userId) setLarpAvatar(userId, account && avatarOf(account));
    applyDisplayName();
    swapNames();
}

/** Connections added before links existed, or while Roblox couldn't be reached */
async function addMissingLinks() {
    const id = owner;
    for (const { type, name, link } of settings.plain.connections ?? []) {
        if (type !== "roblox" && type !== "steam" && type !== "youtube" || link !== undefined) continue;
        try {
            const found = await findLink(type, name);
            if (owner !== id || !running) return;
            // Read again, because the list may have changed while we waited
            settings.store.connections = (settings.plain.connections ?? []).map(other =>
                other.type === type && other.name === name && other.link === undefined ? { ...other, link: found } : other);
        } catch (e) {
            logger.warn("Could not find the profile of", name, e);
        }
    }
}

function parseCreated(value?: string) {
    if (!value || value < DISCORD_LAUNCH) return;
    const date = new Date(value);
    return isNaN(date.getTime()) || date.getTime() > Date.now() ? undefined : date.getTime();
}

let running = false;

const swapper = new NameSwapper();

/** Settings that change who you look like */
const IDENTITY = ["displayName", "username", "accounts", "activeAccount"] as const;

/** Settings that change your badges */
const BADGE_SETTINGS = ["badges", "badgeText", "badgeOrder", "hiddenBadges", "badgeDay", "created", "showLarp"] as const;

function swapNames() {
    const me = running && owner === myId() ? UserStore?.getCurrentUser() : undefined;
    const names = new Map<string, string>();
    const add = (real?: string | null, chosen?: string) => {
        chosen = chosen?.trim();
        if (real && chosen && real !== chosen) names.set(real, chosen);
    };
    const { displayName, username } = identity();
    add(me?.globalName, displayName);
    // Last, so it wins when both names are the same
    add(me?.username, username);
    swapper.start(names, names.has(me?.username ?? "") ? me?.username : undefined);
}

/** What someone else shared. Their About Me is there once their profile has loaded. */
function sharedBy(userId?: string) {
    if (!running || !userId || isMe(userId) || !settings.plain.showLarp) return;
    try {
        return readShared(userId, UserProfileStore?.getUserProfile(userId)?.bio);
    } catch (e) {
        logger.error("Could not read someone's Larp", e);
    }
}

/** In the order they were picked, or dragged into */
const chosenBadges = (userId?: string) =>
    ((isMe(userId) ? settings.plain.badges : sharedBy(userId)?.badges) ?? []).flatMap(id => ALL_BADGES.get(id) ?? []);

/** Without the time zone, so another person gets the same badge dates */
const createdDay = (userId: string, value?: string) => parseCreated(value) ? Date.parse(value!) : accountCreated(userId);

const BadgeDirectoryStore = findStoreLazy("BadgeDirectoryStore");

/** How someone's badges should look, or nothing when they're all real */
function lookOf(userId?: string): Look | undefined {
    if (!running || !userId || owner !== myId()) return;
    if (!isMe(userId)) {
        const larp = sharedBy(userId);
        return larp && (larp.badges.length || larp.hidden?.length) ? { badges: larp.badges, hidden: larp.hidden, shared: true, day: larp.day, created: createdDay(userId, larp.created) } : undefined;
    }
    const { badges, badgeOrder, hiddenBadges, badgeText, badgeDay, created } = settings.plain;
    if (!badges?.length && !hiddenBadges?.length) return;
    return { badges: badges ?? NOTHING, order: badgeOrder, hidden: hiddenBadges, texts: badgeText, day: badgeDay, created: createdDay(userId, created) };
}

/** Runs one of the parts that Discord calls all the time. If it breaks, the real badges show. */
function safely<T>(real: T, change: () => T) {
    try {
        return change();
    } catch (e) {
        logger.error("Could not change the badges", e);
        return real;
    }
}

function learnFrom(badges: CatalogBadge[]) {
    safely(false, () => learn(badges));
}

/** Discord only looks at its badges again when it's told that something changed */
const refreshBadges = () => {
    const { badges, badgeDay } = settings.plain;
    // Picking badges a month later moves the dates along, so "6 months" stays true
    if (running && badges?.length && !(badgeDay && today() - badgeDay < 25)) settings.store.badgeDay = today();
    safely(undefined, () => BadgeDirectoryStore.emitChange());
};

/** The ones Discord has no number for. The rest go through directory.ts. */
const larpBadges: ProfileBadge = {
    id: "bytecord_larp",
    shouldShow: ({ userId }) => running && (isMe(userId) || !!sharedBy(userId)),
    getBadges: ({ userId }) => chosenBadges(userId).filter(badge => !inDirectory(badge.id)).map(badge => {
            const text = isMe(userId) && settings.plain.badgeText?.[badge.id]?.trim() || "";
            // Discord keeps what it knows about an id, so a new text needs a new id
            return { id: `bytecord_larp_${badge.id}_${text}`, key: badge.id, name: badge.name, description: badge.name, infoLabel: text, iconSrc: badge.icon, largeIconSrc: badge.largeIcon };
        })
};

function toggleBadge(chosen: string[], badge: LarpBadge, group: LarpBadgeGroup) {
    // Discord only ever shows one level per group, so picking a new one replaces the old one.
    const others = chosen.filter(id => id !== badge.id && !(group.pickOne && group.badges.some(b => b.id === id)));
    return chosen.includes(badge.id) ? others : [...others, badge.id];
}

/** Only the buttons that change are drawn again. There are a lot of them. */
const BadgeButton = LazyComponent(() => React.memo(function BadgeButton({ badge, group, on, onPick }: {
    badge: LarpBadge; group: LarpBadgeGroup; on: boolean; onPick(badge: LarpBadge, group: LarpBadgeGroup): void;
}) {
    return (
        <Tooltip text={badge.name}>
            {props => (
                <button {...props} type="button" className={cl("badge")} aria-pressed={on} aria-label={badge.name} onClick={() => onPick(badge, group)}>
                    <img src={iconFor(badge)} alt="" width={28} height={28} loading="lazy" />
                </button>
            )}
        </Tooltip>
    );
}));

const BadgeGroup = LazyComponent(() => React.memo(function BadgeGroup({ group, on, onPick }: {
    group: LarpBadgeGroup; on: string; onPick(badge: LarpBadge, group: LarpBadgeGroup): void;
}) {
    const chosen = on.split(",");
    return (
        <section>
            <Heading>{group.title}</Heading>
            <div className={cl("badges")}>
                {group.badges.map(badge => <BadgeButton key={badge.id} badge={badge} group={group} on={chosen.includes(badge.id)} onPick={onPick} />)}
            </div>
        </section>
    );
}));

function BadgePicker({ chosen, onChange }: { chosen: string[]; onChange(badges: string[]): void; }) {
    const now = useRef({ chosen, onChange });
    now.current = { chosen, onChange };
    const [onPick] = useState(() => (badge: LarpBadge, group: LarpBadgeGroup) =>
        now.current.onChange(toggleBadge(now.current.chosen, badge, BADGE_GROUPS.find(g => g.title === group.title) ?? group)));

    const [search, setSearch] = useState("");
    const [selected, setSelected] = useState(false);
    const query = search.trim().toLowerCase();
    const groups = useMemo(() => BADGE_GROUPS.map(group => ({ ...group, badges: group.badges.filter(b =>
        (!selected || chosen.includes(b.id)) && (group.title + " " + b.name).toLowerCase().includes(query)) }))
        .filter(group => group.badges.length), [query, selected, chosen]);
    return <><div className="hc-larp-tools">
        <TextInput placeholder="Search badges" value={search} onChange={setSearch} />
        <Button size="small" variant={selected ? "primary" : "secondary"} onClick={() => setSelected(!selected)}>Selected ({chosen.length})</Button>
        <Button size="small" variant="secondary" disabled={!chosen.length} onClick={() => onChange([])}>Clear all</Button>
    </div>
    {!groups.length && <Paragraph>No matching badges.</Paragraph>}
    {groups.map(group => (
        <BadgeGroup key={group.title} group={group} onPick={onPick} on={group.badges.filter(badge => chosen.includes(badge.id)).map(badge => badge.id).join()} />
    ))}</>;
}

function Accounts() {
    const [accounts, setAccounts] = useSaved("accounts", NOTHING);
    return (
        <>
            <Paragraph>They show up in Discord's Switch Accounts menu. Switch to one to look like it.</Paragraph>
            <AccountEditor accounts={accounts} onChange={next => {
                if (profile.activeAccount && !next.some(a => a.id === profile.activeAccount))
                    update({ accounts: next, activeAccount: undefined });
                else setAccounts(next);
            }} />
        </>
    );
}

// Each part keeps its own setting, so changing one doesn't redraw the others.

function NameField({ setting, title, placeholder }: { setting: "displayName" | "username"; title: string; placeholder: string; }) {
    const [value, setValue] = useSaved(setting, "");
    return (
        <section>
            <Heading>{title}</Heading>
            <TextInput value={value} maxLength={32} placeholder={placeholder} onChange={setValue} />
        </section>
    );
}

function DateField() {
    const [created, setCreated] = useSaved("created", "");
    return (
        <section>
            <Heading>Member since</Heading>
            <input
                type="date"
                className={cl("date")}
                aria-label="Member since"
                value={created}
                min={DISCORD_LAUNCH}
                max={new Date().toISOString().slice(0, 10)}
                onChange={e => { if (e.currentTarget.validity.valid) setCreated(e.currentTarget.value); }}
            />
        </section>
    );
}

function Connections() {
    const [connections, setConnections] = useSaved("connections", NOTHING);
    return <ConnectionEditor connections={connections} onChange={setConnections} />;
}

function BadgeTexts({ chosen }: { chosen: string[]; }) {
    const [texts, setTexts] = useSaved("badgeText", NO_TEXTS);
    if (!chosen.length) return null;

    return (
        <section>
            <Heading>Text under your badges</Heading>
            <Paragraph>Leave one empty to use Discord's own text.</Paragraph>
            {chosen.map(id => {
                const badge = ALL_BADGES.get(id);
                return badge && (
                    <div key={id} className={cl("badge-text")}>
                        <img src={iconFor(badge)} alt="" width={24} height={24} />
                        <TextInput
                            value={texts[id] ?? ""}
                            maxLength={60}
                            aria-label={`Text under ${badge.name}`}
                            placeholder={officialText(id) ?? "Discord's own text"}
                            onChange={text => setTexts({ ...texts, [id]: text })}
                        />
                    </div>
                );
            })}
        </section>
    );
}

function Badges() {
    const [badges, setBadges] = useSaved("badges", NOTHING);
    return (
        <>
            <BadgePicker chosen={badges} onChange={next => {
                if (!next.length) update({ badges: [], hiddenBadges: [], badgeOrder: [] });
                else setBadges(next);
            }} />
            <BadgeTexts chosen={badges} />
        </>
    );
}

/** Your Larp the way others would get it */
function currentCode() {
    const { badges = [], hiddenBadges, badgeDay, created, connections = [] } = settings.plain;
    return encode({ badges: withoutHidden(badges, hiddenBadges), day: badges.length ? badgeDay : undefined, username: identity().username, created: parseCreated(created) ? created : undefined, connections, hidden: hiddenBadges });
}

/** What other people get to see */
const SHARED_SETTINGS = ["badges", "hiddenBadges", "badgeDay", "username", "created", "connections", "accounts", "activeAccount"] as const;

const SYNC_DELAY = 10_000;
/** Discord doesn't like it when someone's profile changes all the time */
const SYNC_REST = 60_000;
let syncTimer: ReturnType<typeof setTimeout> | undefined;
let lastSync = 0;

/** Sends your changes once you've stopped making them, if you share your Larp */
function syncShared(delay = SYNC_DELAY) {
    clearTimeout(syncTimer);
    syncTimer = undefined;
    if (!running || !settings.plain.shared || settings.plain.shared === currentCode()) return;

    syncTimer = setTimeout(async () => {
        syncTimer = undefined;
        const code = currentCode();
        if (!running || !settings.plain.shared || settings.plain.shared === code) return;

        lastSync = Date.now();
        const id = owner;
        const problem = await saveCode(code, true);
        if (id !== owner) return;
        // You may have clicked Stop sharing in the meantime
        if (!settings.plain.shared) return;
        if (problem === GONE) settings.store.shared = undefined;
        else if (problem) showToast({ text: `Your Larp wasn't sent to other people. ${problem}`, variant: "critical" });
        else {
            settings.store.shared = code;
            syncShared();
        }
    }, Math.max(delay, lastSync + SYNC_REST - Date.now()));
}


function Share() {
    settings.use([...SHARED_SETTINGS, "shared", "showLarp"]);

    const id = owner;
    const existing = useStateFromStores([UserProfileStore], () => findCode(UserProfileStore.getUserProfile(id)?.bio));
    return <><ShareBox code={currentCode()} existing={!!existing} shared={settings.plain.shared} onShared={code => { if (owner === id) settings.store.shared = code; }} showLarp={!!settings.plain.showLarp} onShowLarp={on => settings.store.showLarp = on} />
        <Paragraph>Sharing includes up to 20 visible badges and 10 connections. Extra accounts and their pictures stay on this device. Switching profiles can change the username you share.</Paragraph></>;
}

function refreshSettingsTitle(previous:string) {
    const next=larpTitle();
    if (previous===next) return;
    const link=document.querySelector('[data-list-item-id="settings-sidebar___hexcord_larp_panel"]');
    if (!link) return;
    function update(node:Element) {
        const text=node.firstChild;
        if (text?.nodeType===Node.TEXT_NODE && text.nodeValue===previous) text.nodeValue=next;
    }
    link.querySelectorAll("div").forEach(update);
    if (link.getAttribute("aria-current")==="page")
        link.closest('[role="dialog"]')?.querySelectorAll('[class*="breadcrumbText_"], [class*="hiddenVisually_"] h1').forEach(update);
}
const iconKeys=Object.keys(tabIcons) as TabIcon[];
function iconName(id:TabIcon) {
    return id.replace(/-2$/, "").replaceAll("-", " ").replace(/^./, c=>c.toUpperCase());
}
function TabGlyph({id,width=20,height=20}:IconProps & {id:TabIcon}) {
    const Shape=tabIcons[id];
    return <svg aria-hidden="true" data-tab-icon={id} width={width} height={height} viewBox="0 0 24 24"
        fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <Shape/>
    </svg>;
}
const savedIcon=()=>profile.tabIcon ?? "mask";
export function LarpIcon({width,height}:IconProps) {
    const id=React.useSyncExternalStore(subscribe,savedIcon);
    return <TabGlyph id={id} width={width} height={height}/>;
}
function IconPicker({draft,choose}:{draft:{tabName:string;tabIcon:TabIcon};choose:(id:TabIcon)=>void}) {
    const [query,search]=React.useState("");
    const term=query.trim().toLowerCase();
    const matches=iconKeys.filter(id=>iconName(id).toLowerCase().includes(term));
    return <>
        <div className="hl-tab-preview">
            <TabGlyph id={draft.tabIcon}/><strong>{draft.tabName.trim()||"Larp"}</strong>
        </div>
        <div className="hl-picker-title">
            <strong>Sidebar icon</strong><span>{iconName(draft.tabIcon)}</span>
            <button disabled={draft.tabIcon==="mask"} onClick={()=>{choose("mask");search("");}}>Reset icon</button>
        </div>
        <input type="search" className="hl-icon-search" aria-label="Search icons" placeholder={"Search "+iconKeys.length+" icons"}
            value={query} onChange={e=>search(e.currentTarget.value)}/>
        <div className="hl-icon-grid" role="group" aria-label="Sidebar icons">
            {matches.map(id=><button key={id} title={iconName(id)} aria-label={iconName(id)}
                aria-pressed={draft.tabIcon===id} onClick={()=>choose(id)}><TabGlyph id={id}/></button>)}
            {!matches.length&&<p>No icons found. Try another name.</p>}
        </div>
    </>;
}
export function larpProfile(original:{userId:string}|null) {
    const p=original && running && isMe(original.userId) ? profile : undefined;
    if(!p || !original || (!p.tagline&&!p.pronouns))return original;
    const descriptors=Object.getOwnPropertyDescriptors(original) as PropertyDescriptorMap;
    if(p.tagline)descriptors.bio={value:p.tagline,enumerable:true};
    if(p.pronouns)descriptors.pronouns={value:p.pronouns,enumerable:true};
    return Object.create(Object.getPrototypeOf(original),descriptors);
}
export function larpTitle() { return profile.tabName?.trim() || "Larp"; }

const sections = ["Identity", "Badges", "Connections", "Accounts", "Sharing", "Sidebar"] as const;

// Keep the measurement frame in Discord's centered column. Only the inner
// panel expands, so selecting another section never changes the measurement.
function fitPane(frame: HTMLDivElement) {
    let pane = frame.parentElement;
    while (pane && pane !== document.body && !/^(auto|scroll|overlay)$/.test(getComputedStyle(pane).overflowY))
        pane = pane.parentElement;
    if (!pane || pane === document.body) return;
    const scroller = pane;
    const measure = () => {
        const column = frame.getBoundingClientRect();
        const left = scroller.getBoundingClientRect().left + scroller.clientLeft;
        const available = Math.min(column.left - left, left + scroller.clientWidth - column.right);
        const extra = Math.max(0, Math.floor(available - 24));
        frame.style.setProperty("--hc-larp-extra", extra + "px");
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(scroller);
    return () => observer.disconnect();
}

export function Editor() {
    const frame = React.useRef<HTMLDivElement>(null);
    React.useLayoutEffect(() => {
        if (frame.current) return fitPane(frame.current);
    }, []);
    return <div className="hc-larp-frame" ref={frame}><ProfileEditor /></div>;
}

function ProfileEditor() {
    useProfile();
    const [page, select] = useState<typeof sections[number]>("Badges");
    if (!ready || owner !== myId()) return <div className="hl-root">{error || (myId() ? "Loading profile…" : "Sign in to edit your profile.")}
        {error && <button onClick={() => void loadAccount()}>Retry</button>}</div>;
    const title = larpTitle();
    return <div className="hc-larp" key={owner}>
        <div className="hl-root">
            <header>
                <div><h2>{title}</h2><p>Changes save automatically for this account.</p></div>
                <button className="hl-toggle" role="switch" aria-checked={!!profile.enabled}
                    onClick={() => update({ enabled: !profile.enabled })}>Enable {title}<i /></button>
            </header>
            <div className="hl-segments" role="group" aria-label="Profile settings">
                {sections.map(name => <button key={name} aria-pressed={page === name}
                    onClick={() => select(name)}>{name}</button>)}
            </div>
        </div>
        {error && <p role="alert">{error}</p>}
        <div className={cl("editor")} key={page}>
            {page === "Identity" && <>
                <NameField setting="displayName" title="Display name" placeholder="Use your account name" />
                <NameField setting="username" title="Username" placeholder="Use your account username" />
                <section><Heading>Pronouns</Heading><TextInput maxLength={32} value={profile.pronouns ?? ""}
                    onChange={pronouns => update({ pronouns })} /></section>
                <section><Heading>About me</Heading><textarea aria-label="About me" rows={3} maxLength={190}
                    value={profile.tagline ?? ""} onChange={e => update({ tagline: e.currentTarget.value })} /></section>
                <DateField />
            </>}
            {page === "Badges" && <Badges />}
            {page === "Connections" && <section><Heading>Connections</Heading><Connections /></section>}
            {page === "Accounts" && <section><Heading>Switch Accounts</Heading><Accounts /></section>}
            {page === "Sharing" && <Share />}
            {page === "Sidebar" && <div className="hl-root">
                <div className="hc-larp-name">
                    <label>Sidebar name<input maxLength={24} placeholder="Larp" value={profile.tabName ?? ""}
                    onChange={e => update({ tabName: e.currentTarget.value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "") })} /></label>
                    <button onClick={() => update({ tabName: "" })}>Reset name</button>
                </div>
                <IconPicker draft={{ tabName: title, tabIcon: profile.tabIcon ?? "mask" }} choose={tabIcon => update({ tabIcon })} />
            </div>}
        </div>
        <div className="hc-larp-reset"><Button size="small" variant="dangerSecondary" disabled={!!profile.shared}
            onClick={async () => {
                const id = owner;
                if (await confirmAction({ title: "Reset this profile?", subtitle: "Remove your local identity, badges, connections and extra accounts. Your sidebar stays the same.", confirmText: "Reset", cancelText: "Cancel" }) && id === owner)
                    update({ displayName: "", username: "", pronouns: "", tagline: "", created: "", badges: [], badgeText: {}, badgeOrder: undefined, hiddenBadges: undefined, badgeDay: undefined, connections: [], accounts: [], activeAccount: undefined });
            }}>Reset profile</Button>
            {profile.shared && <Paragraph>Stop sharing before resetting your profile.</Paragraph>}
        </div>
    </div>;
}

let asking = false;

/** The first time you open the profile of someone who shares their Larp */
async function askToShow(userProfile?: { user?: { id?: string; bio?: string; }; user_profile?: { bio?: string; }; }) {
    const id = userProfile?.user?.id;
    if (asking || !running || !id || isMe(id) || settings.plain.showLarp !== undefined) return;
    if (!findCode(userProfile?.user_profile?.bio ?? userProfile?.user?.bio)) return;

    asking = true;
    try {
        const accountId = owner;
        const choice = await confirmAction({
            title: "See other people's Larp?",
            subtitle: "This person shares a custom profile with compatible clients. If you say yes, you'll see made-up badges, usernames, dates and connections on people's profiles, and they'll look real. Right-click someone to see their real username. You can change this in Larp's settings.",
            confirmText: "Show Larp",
            cancelText: "No thanks"
        });
        if (owner === accountId) settings.store.showLarp = choice;
    } finally {
        asking = false;
    }
}

const addEditLarp: NavContextMenuPatchCallback = (children, { user }: { user?: User; }) => {
    if (user && sharedBy(user.id)) {
        children.push(
            <Menu.MenuItem
                id="vc-larp-real-name"
                label={`Real username: @${user.username}`}
                action={() => copyWithToast(user.username, "Copied their real username.")}
            />
        );
    }
    if (!isMe(user?.id)) return;

    children.push(
        <Menu.MenuItem
            id="vc-larp"
            label={"Edit " + larpTitle() + " Profile"}
            leadingAccessory={{ type: "icon", icon: PencilIcon }}
            action={() => openPluginModal(Vencord.Plugins.plugins.Larp)}
        />
    );
};

export default definePlugin({
    name: "Larp",
    description: "Give your own profile any badges, names, connections and accounts you like. Open the HexCord sidebar to edit your local profile.",
    authors: [{ name: "Bytecord", id: 0n }],
    tags: ["Fun", "Appearance", "Customisation"],
    dependencies: ["EditUsers", "BadgeAPI"],
    required: true,
    hidden: true,

    settings: pluginSettings,

    contextMenus: {
        "user-context": addEditLarp,
        "user-profile-overflow-menu": addEditLarp
    },

    patches: [
        {
            // The username in autocomplete, the account switcher and mentions
            find: "getUserTag:",
            replacement: {
                match: /(?<=function \i\((\i),(\i),\i\)\{)(?=if\(null==\1\)return \i\.intl\.string\(.{0,30}?\);if\(!\i\(\1\.username\)\))/,
                replace: "const larpTag=$self.getTag($1,$2);if(larpTag)return larpTag;"
            }
        },
        {
            // The username under the display name on profiles
            find: 'location:"DiscordTag"',
            replacement: {
                match: /(?<=\?)\i\.\i\.getUserTag\((\i)\)(?=:\i,\i=\i&&)/,
                replace: "($self.getProfileTag($1)||$&)"
            }
        },
        {
            // Draws the username on a profile again once their About Me has loaded
            find: /forceUsername:!0,className:\i\.\i,usernameClass:/,
            replacement: {
                match: /(?<=function \i\(\i\)\{let\{user:(\i),usernameIcon:\i,onClickUsername:\i,.{0,120}?\}=\i,)(?=.{0,200}?forceUsername:!0)/,
                replace: "larpName=$self.useProfileTag($1),"
            }
        },
        {
            // The Switch Accounts menu. All or nothing: a made-up account must never reach Discord's real switching code.
            find: '"switch-accounts-submenu"',
            group: true,
            replacement: [
                {
                    match: /(\{multiAccountUsers:(\i)\}=\(0,\i\.\i\)\(\),\i=)\2(?=\.map\()/,
                    replace: "$1$self.withLarpAccounts($2)"
                },
                {
                    match: /(?<=\.map\(\i=>\{let (\i)=new \i\.\i\(\i\),\i=)\1\.id===\i\?\.id/,
                    replace: "$self.isActiveAccount($1.id,$&)"
                },
                {
                    match: /(?<=src:)(\i)\.getAvatarURL\(void 0,40\)(?=,size:\i\.\i\.SIZE_24,"aria-label":\i\.username\})/,
                    replace: "$self.accountAvatar($1.id,()=>$&)"
                },
                {
                    match: /\i\.\i\.getUserTag\((\i),\{mode:"username",identifiable:\i\?"never":"always"\}\)(?=\}\),!\1\.hasUniqueUsername\(\))/,
                    replace: "($self.accountName($1.id)??$&)"
                },
                {
                    match: /(?<=\(0,\i\.\i\)\(\);else\{var \i;)(?=\(\i=(\i)\.id\)!==\i\?\.id&&\()/,
                    replace: "$self.switchAccount($1.id)||"
                }
            ]
        },
        {
            // The same list in the Manage Accounts window
            find: '"manage-multi-account"',
            group: true,
            replacement: [
                {
                    match: /(?<=\{isLoading:\i,multiAccountUsers:\i\}=)\(0,\i\.\i\)\(\)/,
                    replace: "$self.addLarpAccounts($&)"
                },
                {
                    match: /(?<=\i=)\i&&\i\?\.id===(\i)\.id(?=,\i=\i\.tokenStatus)/,
                    replace: "$self.isActiveAccount($1.id,$&)"
                },
                {
                    match: /(?<=src:)(\i)\.getAvatarURL\(void 0,40\)(?=,size:\i\.\i\.SIZE_40)/,
                    replace: "$self.accountAvatar($1.id,()=>$&)"
                },
                {
                    match: /\i\.\i\.getUserTag\((\i),\{mode:"username",identifiable:\i\?"never":"always"\}\)/,
                    replace: "($self.accountName($1.id)??$&)"
                },
                {
                    match: /(?<=\(0,\i\.jsx\)\("div",\{)(?=className:\i\.\i,children:\(0,\i\.jsxs\)\("div",\{className:\i\.\i,children:\[\(0,\i\.jsx\)\(\i\.\i,\{src:)/,
                    replace: '"data-larp-account":!0,'
                },
                {
                    match: /(?<=onClick:function\(\)\{)(?=\i\?(\i)\(0,(\i)\.id\):\()/,
                    replace: "if($self.switchAccount($2.id))return $1(1,$2.id);"
                },
                {
                    match: /(?<=id:"remove-account",label:.{0,40}?,action:\(\)=>\{)(?=let \i;\i\.\i\.logout\("multi_accounts_list",null,(\i)\.id\))/,
                    replace: "if($self.removeAccount($1.id))return;"
                }
            ]
        },
        {
            // The Connections list on full profiles
            find: "?.connectedAccounts==null?",
            replacement: [
                {
                    match: /(?<=,(\i)=)\(0,\i\.\i\)\(\[\i\.\i\],\(\)=>\i\.\i\.getUserProfile\((\i)\)\)(?=,\(0,\i\.useMemo\)\(\(\)=>\1\?\.connectedAccounts==null)/,
                    replace: "$self.useConnections($2,$&)"
                },
                {
                    match: /(?<=let \i=)\i\?\.getPlatformUserUrl\?\.\((\i)\)(?=;return null==\i)/,
                    replace: "$self.connectionLink($1,()=>$&)"
                }
            ]
        },
        {
            // The username in your own panel at the bottom left
            find: /\.useUserTag\(\i,\{decoration:"never"\}\)/,
            replacement: {
                match: /\i\.\i\.useUserTag\((\i),\{decoration:"never"\}\)/,
                replace: "$self.usePanelTag($1,$&)"
            }
        },
        {
            // The "Unlocked" line when you open one that Discord has no number for
            find: ".APRIL_FOOLS_2026?",
            replacement: {
                match: /(?<=function\((\i),\i\)\{)(?=let \i=\(0,\i\.\i\)\(\1\);return \1\.owned\?)/,
                replace: "if($self.isLarpBadge($1))return null;"
            }
        },
        {
            // The "Member Since" date on profiles
            find: /textClassName:\i,tooltipDelay:\i\}=/,
            replacement: {
                match: /\i\.default\.extractTimestamp\((\i)\)(?=,\i\))/,
                replace: "$self.useCreated($1,$&)"
            }
        },
        {
            // The row of badges on a profile. BadgeAPI looks for "return[" here too, so that part stays.
            find: "getLegacyUsername(){",
            replacement: {
                match: /(?<=getBadges\(\)\{)return(\[.{0,400}?\])(?=\}getLegacyUsername\(\)\{)/,
                replace: "return[...$self.badgeRow(this.userId,$1)]"
            }
        },
        {
            // Everything Discord knows about badges
            find: '"BadgeDirectoryStore"',
            group: true,
            replacement: [
                {
                    match: /(?<=getBadges\(\i\)\{let (\i)=.{0,120}?return )null!=\i\?Array\.from\(\i\.badges\.values\(\)\):\[\]/,
                    replace: "$self.badgeDirectory($1,$&)"
                },
                {
                    match: /(?<=getBadgeById\((\i),\i\)\{.{0,300}?let (\i)=.{0,80}?return )null!=\i\?\i\.get\(\i\)\?\.badges\.get\(\i\):void 0/,
                    replace: "$self.directoryBadge($2,$1,$&)"
                }
            ]
        },
        {
            // Dragging and hiding in "Customise your badges". Stays here, because Discord would refuse badges you don't have.
            find: "pendingBadgeHiddenBadges:void 0})},",
            group: true,
            replacement: [
                {
                    match: /(?<=function \i\((\i)\)\{)(?=var \i;let \i=\i\(\),\i=null!=\i&&\(\i=\i\.displayOrder)/,
                    replace: "if($self.saveBadgeOrder($1))return;"
                },
                {
                    match: /(?<=function\((\i)\)\{)(?=var \i,\i;let \i,\i,\{badgeId:)/,
                    replace: "if($self.saveBadgeHidden($1))return;"
                }
            ]
        },
        {
            find: 'location:"BadgeCustomizationPopout"',
            replacement: {
                match: /(?<=reorderableBadges:\i,hiddenBadges:\i\}=\(0,\i\.\i\)\(\),\i=)\(0,\i\.\i\)\(\)/,
                replace: "$self.canArrangeBadges($&)"
            }
        },
        {
            find: '"badge-customization-context"',
            replacement: {
                match: /(?<=reorderableBadges:\i,hiddenBadges:\i\}=\(0,\i\.\i\)\(\),\i=)\(0,\i\.\i\)\(\)/,
                replace: "$self.canArrangeBadges($&)"
            }
        },
        {
            // Redraw the badges on your profile as soon as you pick one
            find: /let \i="legacy_username";/,
            replacement: {
                match: /(?<=function\(\i,\i\)\{)(?=let \i=\i\.\i\.useSetting\(\).{0,250}\.getBadges\(\))/,
                replace: "$self.useBadges();"
            }
        }
    ],

    flux: {
        CONNECTION_OPEN() { void loadAccount(); },
        LOGOUT() {
            generation++;
            clearTimeout(syncTimer);
            running = false;
            restoreDisplayName();
            if (owner) setLarpAvatar(owner);
            swapper.stop();
            owner = "";
            ready = false;
            profile = {};
            redraw();
        },
        // Discord loads these for the profiles you open
        USER_PROFILE_FETCH_SUCCESS: ({ userProfile }) => void askToShow(userProfile),
        BADGE_DIRECTORY_FETCH_SUCCESS: ({ badges }) => learnFrom(badges),
        BADGE_FETCH_SUCCESS: ({ badge }) => learnFrom([badge]),
        BADGE_SUMMARY_FETCH_SUCCESS: ({ badge }) => learnFrom([badge]),
        // Runs again after Discord has saved a real name change
        CURRENT_USER_UPDATE: () => void setTimeout(swapNames)
    },

    start() {
        started = true;
        hookAvatars();
        addProfileBadge(larpBadges);
        void loadAccount();
        loadLearned().then(refreshBadges).catch(e => logger.error("Could not load the badge list", e));
    },

    stop() {
        started = false;
        generation++;
        running = false;
        clearTimeout(syncTimer);
        refreshBadges();
        removeProfileBadge(larpBadges);
        applyDisplayName("");
        const userId = myId();
        if (userId) setLarpAvatar(userId);
        unhookAvatars();
        swapper.stop();
    },

    withLarpAccounts: (users: { id: string; }[]) => running ? [...users, ...(settings.plain.accounts ?? []).map(account => toMenuUser(account, account.id === settings.plain.activeAccount))] : users,

    addLarpAccounts<T extends { multiAccountUsers: { id: string; }[]; }>(result: T): T {
        settings.use(["accounts", "activeAccount"]);
        return { ...result, multiAccountUsers: this.withLarpAccounts(result.multiAccountUsers) };
    },

    isActiveAccount(id: string, original: boolean) {
        const account = running && activeAccount();
        return account ? account.id === id : original;
    },

    accountAvatar(id: string, original: () => string) {
        const account = running && settings.plain.accounts?.find(other => other.id === id);
        if (account) return avatarOf(account);
        if (!isMe(id) || !activeAccount()) return original();

        // Your own row keeps your own picture while you're switched to a made-up account
        const current = setLarpAvatar(id, undefined, true);
        try {
            return original();
        } finally {
            setLarpAvatar(id, current, true);
        }
    },

    accountName(id: string) {
        const account = running && settings.plain.accounts?.find(other => other.id === id);
        if (account) return account.username || "user";
        if (running && isMe(id)) return settings.plain.username?.trim() || UserStore.getCurrentUser()?.username;
    },

    /** True when a made-up account is involved, so Discord's own switching is skipped */
    switchAccount(id: string) {
        const isLarp = running && !!settings.plain.accounts?.some(account => account.id === id);
        if (isLarp) settings.store.activeAccount = id;
        else if (activeAccount()) settings.store.activeAccount = undefined;
        else return false;
        // Back to your own account: nothing to log in to. Any other real account still needs Discord to switch.
        return isLarp || isMe(id);
    },

    removeAccount(id: string) {
        const { accounts = [] } = settings.plain;
        if (!accounts.some(account => account.id === id)) return false;
        update({ accounts: accounts.filter(account => account.id !== id),
            activeAccount: profile.activeAccount === id ? undefined : profile.activeAccount });
        return true;
    },

    getTag(user?: User, options?: { mode?: string; decoration?: string; }) {
        try {
            // Other modes are used for real mentions and friend requests, which need the real name.
            if (!running || options?.mode !== "username" || !isMe(user?.id)) return;
            const name = identity().username;
            return name && (options.decoration === "never" ? name : `@${name}`);
        } catch (e) {
            logger.error("Could not change the username", e);
        }
    },

    getProfileTag(user?: User) {
        return isMe(user?.id) ? this.getTag(user, { mode: "username", decoration: "never" }) : sharedBy(user?.id)?.username;
    },

    useProfileTag(user?: User) {
        settings.use([...IDENTITY, "showLarp"]);
        return useStateFromStores([UserProfileStore], () => this.getProfileTag(user));
    },

    usePanelTag(user: User | undefined, original: string) {
        settings.use([...IDENTITY]);
        return running && isMe(user?.id) && identity().username || original;
    },

    useConnections(userId: string, profile?: { connectedAccounts?: ConnectedAccount[]; }) {
        settings.use(["connections", "showLarp"]);
        const connections = isMe(userId) ? settings.plain.connections : sharedBy(userId)?.connections;
        const real = profile?.connectedAccounts;
        const show = running && !!connections?.length;
        return useMemo(() => show ? { connectedAccounts: [...(real ?? []), ...connections!.map(toAccount)] } : { connectedAccounts: real }, [show, real, connections]);
    },

    // Nothing to link to, or a failed lookup: show the name without an arrow
    connectionLink: ({ larpLink }: { larpLink?: string; }, original: () => string | undefined) =>
        larpLink === undefined ? original() : larpLink || undefined,

    badgeRow(userId: string, badges: { id: string; }[]) {
        return safely(badges, () => {
            const look = lookOf(userId);
            return look ? fillRow(badges, look) : badges;
        });
    },

    badgeDirectory(userId: string, badges: CatalogBadge[]) {
        return safely(badges, () => {
            const look = lookOf(userId);
            return look ? fillAll(userId, badges, look) : badges;
        });
    },

    directoryBadge(userId: string, badgeId: number, badge?: CatalogBadge) {
        return safely(badge, () => {
            const look = lookOf(userId);
            return look ? fillOne(userId, badgeId, badge, look) : badge;
        });
    },

    canArrangeBadges: (original: boolean) => original || !!lookOf(myId()),

    /** True when it was saved here, so Discord doesn't try to */
    saveBadgeOrder(order: number[]) {
        if (!lookOf(myId())) return false;
        update({ badgeOrder: [...order], badges: reorder(settings.plain.badges ?? [], order) });
        return true;
    },

    saveBadgeHidden({ badgeId, hidden }: { badgeId: number; hidden: boolean; }) {
        if (!lookOf(myId())) return false;
        // The first time, start with what you hid in Discord itself
        const before: number[] = settings.plain.hiddenBadges ?? BadgeDirectoryStore.getBadges(myId()).flatMap((badge: CatalogBadge) => badge.hidden ? badge.badge_id : []);
        const others = before.filter(id => id !== badgeId);
        settings.store.hiddenBadges = hidden ? [...others, badgeId] : others;
        return true;
    },

    isLarpBadge: (badge?: { badge_id: string | number; }) => String(badge?.badge_id).includes("-bytecord_larp_"),

    useBadges() {
        settings.use(["badges", "badgeText", "badgeOrder", "hiddenBadges", "badgeDay", "created", "showLarp"]);
    },

    useCreated(userId: string, original: number) {
        try {
            settings.use(["created", "showLarp"]);
            if (!running) return original;
            return parseCreated(isMe(userId) ? settings.plain.created : sharedBy(userId)?.created) ?? original;
        } catch (e) {
            logger.error("Could not change the account date", e);
            return original;
        }
    }
});
