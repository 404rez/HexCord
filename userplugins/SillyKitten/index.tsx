// SPDX-License-Identifier: GPL-3.0-or-later
// Based on TestCord / SillyKitten by x2b and milo. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChatBarButton } from "@api/ChatButtons";
import { SelectedChannelStore, useState } from "@webpack/common";

const settings = definePluginSettings({
    chance: { type: OptionType.NUMBER, description: "Chance of a face after each word (0–100 percent, up to three faces).", default: 20 },
    pronouns: { type: OptionType.BOOLEAN, description: "Include playful pronouns.", default: true },
    force: { type: OptionType.BOOLEAN, description: "Always include at least one face.", default: true }
});
const words: Record<string, string> = {
    that: "nyat", this: "dis", these: "theze", those: "thoze", love: "luv~", like: "lyk~",
    play: "play~", run: "run~", walk: "walkies~", eat: "nom~", drink: "sip~", part: "pwart",
    eye: "eyenya", friend: "friend~", family: "fam~", money: "mwoney", cat: "nyan~", dog: "woof~",
    food: "nom~", different: "diff~", cute: "kawaii~", happy: "happy~", funny: "funny~",
    yes: "yep~", no: "nop~", ok: "okie~", thanks: "thx~", welcome: "welc~", hey: "hewwo~",
    hello: "hewwo~", bye: "bai~", party: "party~", omg: "omg~", wow: "wow~"
};
const pronouns: Record<string, string> = { i: "nya", you: "nyou", they: "thwey", me: "mwee", your: "nyour", our: "nyaour", their: "thwey" };
const faces = ["OwO", "UwU", "-w-", ":3", ";3c", "qwq", "0w0", "'w'", "-3-"];
const face = () => " " + faces[Math.floor(Math.random() * faces.length)];
function Icon() { return <span aria-hidden="true">:3</span>; }
let active = "";
function clear() { active = ""; }

export default definePlugin({
    name: "SillyKitten",
    description: "Toggle playful kitten vocabulary and random faces for the current conversation only.",
    authors: [{ name: "x2b and milo", id: 0n }],
    tags: ["Chat", "Fun"],
    settings,
    dependencies: ["MessageEventsAPI", "ChatInputButtonAPI"],
    stop: clear,
    flux: { LOGOUT: clear, CHANNEL_SELECT({ channelId }) { if (channelId !== active) clear(); } },
    chatBarButton: {
        icon: Icon,
        render({ isMainChat, channel }) {
            const [, refresh] = useState(0);
            if (!isMainChat) return null;
            const on = active === channel.id;
            return <ChatBarButton tooltip={on ? "Disable kitten writing" : "Enable kitten writing in this conversation"}
                onClick={() => { active = on ? "" : channel.id; refresh(n => n + 1); }}>
                <span style={{ color: on ? "var(--text-brand)" : undefined }}>{on ? "=^.^=" : ":3"}</span>
            </ChatBarButton>;
        }
    },
    onBeforeMessageSend(id, message) {
        const input = message.content;
        if (id !== active || id !== SelectedChannelStore.getChannelId() || !input?.trim() || /^\s*[!/>]|https?:|www\.|[\x60@<>]|:\w+:|\|\|/i.test(input)) return;
        const { chance, force, pronouns: change } = settings.store;
        let count = 0;
        let text = input.replace(/\b[a-z]+\b/gi, word => {
            const key = word.toLowerCase();
            const value = Object.hasOwn(words, key) ? words[key] : change && Object.hasOwn(pronouns, key) ? pronouns[key] : word;
            if (count < 3 && Math.random() * 100 < chance) { count++; return value + face(); }
            return value;
        });
        if (force && !count) text += face();
        if (text.length <= 2000) message.content = text;
    }
});
