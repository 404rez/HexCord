// HexCord adaptation of Kittycord · src/kittycordplugins/customBadges/index.tsx
/*
 * Kittycord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { addProfileBadge, removeProfileBadge, type ProfileBadge } from "@api/Badges";
import { UserStore } from "@webpack/common";
const settings = definePluginSettings({
    emoji: { type: OptionType.STRING, default:"⭐", description:"Badge emoji or short symbol" },
    title: { type: OptionType.STRING, default:"Personal badge", description:"Tooltip on your profile" }
});

const badge: ProfileBadge = {
        id:"hexcord-local-badge",
        shouldShow: ({ userId }) => userId === UserStore.getCurrentUser()?.id,
        component: () => {
            const { emoji, title } = settings.use(["emoji","title"]);
            return <span aria-label={title} title={title} style={{ fontSize:18 }}>{Array.from(emoji).slice(0,6).join("")}</span>;
        }
    };
export default definePlugin({
    name: "CustomBadges",
    description: "Create a personal profile badge with an emoji and a tooltip, visible locally.",
    authors: [{ name: "Kittycord", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    dependencies: ["BadgeAPI"],
    start() { addProfileBadge(badge); },
    stop() { removeProfileBadge(badge); }
});
