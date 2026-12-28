// SPDX-License-Identifier: GPL-3.0-or-later
// Reviewed local adaptations. Credits and scope in interface19.md.
import { addContextMenuPatch, removeContextMenuPatch, type NavContextMenuPatchCallback } from "@api/ContextMenu";
import { addMessageAccessory, removeMessageAccessory } from "@api/MessageAccessories";
import { get, set } from "@api/DataStore";
import { insertTextIntoChatInputBox } from "@utils/discord";
import { DraftStore, DraftType, FluxDispatcher, Menu, PresenceStore, React, SelectedChannelStore, SelectedGuildStore, showToast, StreamerModeStore, UserGuildSettingsStore, UserStore } from "@webpack/common";

function required(value?: string) {
    if (!value) throw Error("Missing reviewed interface data");
    return value;
}

// A shared subscription removes mounted output immediately when a package stops.
// Renders plain data only and does not scan or rewrite the message list.
export function registerInline(name: string, render: (message: any) => React.ReactNode) {
    const subscribers = new Set<() => void>();
    let revision = 0, enabled = true;
    function subscribe(fn: () => void) {
        subscribers.add(fn);
        return () => { subscribers.delete(fn); };
    }
    function refresh() {
        revision++;
        subscribers.forEach(fn => fn());
    }
    function Row({ message }: Record<string, any>) {
        React.useSyncExternalStore(subscribe, () => revision);
        if (!enabled || !message || message.blocked) return null;
        return render(message);
    }
    addMessageAccessory("hc-" + name, Row);
    return { refresh, stop() {
        enabled = false;
        removeMessageAccessory("hc-" + name);
        refresh();
        subscribers.clear();
    } };
}

function preference(name: string, notify: () => void) {
    let account = "", alive = true, ready = false;
    let map = new Map<string, number>();
    function load() {
        const id = account = UserStore.getCurrentUser()?.id ?? "";
        ready = false;
        map = new Map();
        notify();
        const target = map;
        if (id) void get<[string, number][]>("hexcord.local." + name + "." + id).then(rows => {
            if (!alive || target !== map) return;
            if (rows != null && !Array.isArray(rows)) throw Error("Invalid preference list");
            ready = true;
            if (!rows) return;
            for (const [key, value] of rows)
                if (/^\d+$/.test(key) && Number.isFinite(value)) map.set(key, value);
            notify();
        }).catch(() => showToast({ text: "Cannot read " + name + " preferences" }));
    }
    function accountChanged() {
        if ((UserStore.getCurrentUser()?.id ?? "") !== account) load();
    }
    load();
    UserStore.addChangeListener(accountChanged);
    return {
        read: (key: string) => map.get(key),
        save(key: string, value?: number) {
            if (!alive || !account || account !== UserStore.getCurrentUser()?.id || !/^\d+$/.test(key)) return;
            if (!ready) { showToast({ text: "Preferences unavailable. Try again shortly." }); return; }
            if (value == null) map.delete(key);
            else map.set(key, value);
            notify();
            void set("hexcord.local." + name + "." + account, [...map]).catch(() => showToast({ text: "Cannot save " + name + " preferences" }));
        },
        stop() {
            alive = false;
            UserStore.removeChangeListener(accountChanged);
            map.clear();
        }
    };
}

function timeZones(name: string, source: string) {
    const title = required(source.match(/Time display format/)?.[0]);
    let timer: number | undefined;
    let current: ReturnType<typeof registerInline> | undefined;
    const offsets = preference(name, () => current?.refresh());
    const inline = current = registerInline(name, message => {
        if (StreamerModeStore.enabled) return null;
        const minutes = offsets.read(message.author?.id);
        if (minutes == null) return null;
        const date = new Date(Date.now() + minutes * 60000);
        return <small title={title + " · UTC offset in minutes: " + minutes}>Local time · {date.toISOString().slice(11,16)}</small>;
    });
    const patch: NavContextMenuPatchCallback = (items, { user }) => {
        if (!user?.id) return;
        const choices = [<Menu.MenuItem key="clear" id="hc-zone-clear" label="Remove time" action={() => offsets.save(user.id)} />];
        for (let hour = -12; hour <= 14; hour++) {
            const label = "UTC" + (hour < 0 ? "−" : "+") + Math.abs(hour);
            choices.push(<Menu.MenuItem key={hour} id={"hc-zone-" + hour} label={label}>
                {(Math.abs(hour) === 14 ? [0] : [0,15,30,45]).map(m =>
                    <Menu.MenuItem key={m} id={"hc-min-" + hour + "-" + m} label={label + ":" + String(m).padStart(2,"0")}
                        action={() => offsets.save(user.id, hour * 60 + (hour < 0 ? -m : m))} />)}
            </Menu.MenuItem>);
        }
        items.push(<Menu.MenuItem id="hc-timezone" label="Set local time">{choices}</Menu.MenuItem>);
    };
    addContextMenuPatch("user-context", patch);
    const tick = () => {
        inline.refresh();
        timer = window.setTimeout(tick, 60000 - Date.now() % 60000);
    };
    tick();
    StreamerModeStore.addChangeListener(inline.refresh);
    return () => {
        clearTimeout(timer);
        StreamerModeStore.removeChangeListener(inline.refresh);
        removeContextMenuPatch("user-context", patch);
        offsets.stop();
        inline.stop();
    };
}

function localToggle(name: string, source: string) {
    const activity = name === "HideFriendActivity";
    const nav = activity ? "user-context" : "guild-context";
    const title = required(source.match(activity ? /Hide activity/ : /Mute Server Locally/)?.[0]);
    const store = activity ? PresenceStore : UserGuildSettingsStore;
    const prefs = preference(name, () => store.emitChange());
    const undo: (() => void)[] = [];
    let alive = true;
    const patch: NavContextMenuPatchCallback = (items, props) => {
        const id = activity ? props.user?.id : props.guild?.id;
        if (!id) return;
        const active = prefs.read(id);
        const label = active ? activity ? "Show activity" : "Unmute server locally" : title;
        items.push(<Menu.MenuItem id={"hc-local-" + name} label={label} action={() => prefs.save(id, active ? undefined : 1)} />);
    };
    function wrap(key: string, hidden: () => unknown) {
        const target = store as unknown as Record<string, (...args: any[]) => unknown>;
        const original = target[key];
        if (typeof original !== "function") throw Error("Missing Discord store method " + key);
        const own = Object.hasOwn(target, key);
        const handler = function (this: unknown, ...args: any[]) {
            if (alive && prefs.read(args[0])) return hidden();
            return original.apply(this, args);
        };
        target[key] = handler;
        undo.push(() => {
            if (target[key] !== handler) return;
            if (own) target[key] = original;
            else delete target[key];
        });
    }
    function stop() {
        alive = false;
        prefs.stop();
        undo.forEach(fn => fn());
        removeContextMenuPatch(nav, patch);
        store.emitChange();
    }
    try {
        if (activity) {
            wrap("getActivities", () => []);
            wrap("getPrimaryActivity", () => null);
        } else wrap("isMuted", () => true);
        addContextMenuPatch(nav, patch);
    } catch (error) { stop(); throw error; }
    return stop;
}

export function activateInterface19(name: string, source: string): () => void {
    switch (name) {
        case "CallTimeRange": {
            const title = required(source.match(/Call ran from/)?.[0]);
            return registerInline(name, message => {
                if (!message.call?.endedTimestamp) return null;
                const start = new Date(Number(message.timestamp)), end = new Date(Number(message.call.endedTimestamp));
                if (!(end >= start)) return null;
                return <small>{title} {start.toLocaleString()} – {end.toLocaleString()}</small>;
            }).stop;
        }
        case "ShowMeYourTime": return timeZones(name, source);
        case "HideFriendActivity":
        case "MuteLocally": return localToggle(name, source);
        case "NotificationPrompter": {
            const text = required(source.match(/This server has all message notifications enabled\./)?.[0]);
            let last: string | null | undefined;
            function check() {
                const id = SelectedGuildStore.getGuildId();
                if (last === id) return;
                last = id;
                if (id && UserGuildSettingsStore.getMessageNotifications(id) === 0 && !UserGuildSettingsStore.isMuted(id))
                    showToast({ text });
            }
            check();
            SelectedGuildStore.addChangeListener(check);
            return () => SelectedGuildStore.removeChangeListener(check);
        }
        case "EasierSilentMessages": {
            const prefix = required(source.match(/@silent /)?.[0]);
            let timer: number | undefined;
            function sent({ message }: any) {
                if (!message?.channel_id || !(message.flags & 4096) || message.state !== "SENDING" ||
                    message.author?.id !== UserStore.getCurrentUser()?.id) return;
                clearTimeout(timer);
                timer = window.setTimeout(() => {
                    if (SelectedChannelStore.getChannelId() === message.channel_id &&
                        !DraftStore.getDraft(message.channel_id, DraftType.ChannelMessage)) insertTextIntoChatInputBox(prefix);
                }, 0);
            }
            FluxDispatcher.subscribe("MESSAGE_CREATE", sent);
            return () => { clearTimeout(timer); FluxDispatcher.unsubscribe("MESSAGE_CREATE", sent); };
        }
        case "QuoteOnStartup": {
            const quotes = Array.from(source.matchAll(/^\s*"([^"\n]+ – [^"\n]+)",/gm), m => m[1]);
            showToast({ text: required(quotes[Math.floor(Math.random() * quotes.length)]) });
            return () => {};
        }
    }
    const style = document.createElement("style");
    const controller = new AbortController();
    if (name === "BetterPictureInPicture") {
        const speed = Number(required(source.match(/deltaY \* (-0\.1)/)?.[1]));
        let size = 100;
        function resize(value: number) {
            size = Math.max(50, Math.min(300, value));
            style.textContent = '[class*="pictureInPictureVideo_"]{width:' + size * 3.2 + 'px!important;height:' + size * 1.8 + 'px!important}';
        }
        const inside = (e: MouseEvent) => e.target instanceof Element && e.target.closest('[class*="pictureInPictureVideo_"]');
        document.addEventListener("wheel", e => {
            if (!inside(e) || e.ctrlKey) return;
            e.preventDefault();
            resize(size + e.deltaY * speed);
        }, { passive: false, signal: controller.signal });
        document.addEventListener("dblclick", e => { if (e.altKey && inside(e)) resize(100); }, { signal: controller.signal });
    } else if (name === "MinimizeServerSidebar") {
        const width = required(source.match(/serverSidebarWidth = "(72px)"/)?.[1]);
        style.textContent = '@media (hover:hover){nav[class*="guilds_"]:not(:hover,:focus-within){width:8px!important;min-width:8px!important;overflow:hidden!important}nav[class*="guilds_"]:hover{min-width:' + width + '!important}}';
    } else if (name === "RemoveEvents") {
        const label = required(source.match(/Events button/)?.[0]).split(" ")[0];
        style.textContent = '[class*="sidebarList_"] li:has(a[href$="/events"],[aria-label="' + label + '" i],[data-list-item-id$="___guild-events"]){display:none!important}';
    } else if (name === "SingleTitleBar") {
        const selector = required(source.match(/leadingGrow_/)?.[0]);
        style.textContent = '[class*="bar_"]:has(>[class*="' + selector + '"]):not(:has([class*="winButton_"],[class*="winButtons_"])){display:none!important}';
    } else if (name === "SaySomethingCute") {
        const prompt = required(source.match(/Send something cute\.\.\. ✨/)?.[0]);
        style.textContent = '[class*="channelTextArea"] [class*="placeholder_"]{font-size:0!important}[class*="channelTextArea"] [class*="placeholder_"]::before{content:"' + prompt + '";font:italic 1rem var(--font-primary);color:var(--text-muted)}';
    } else throw Error("Unknown interface package");
    style.dataset.hcUtility = name;
    document.head.append(style);
    return () => { controller.abort(); style.remove(); };
}
