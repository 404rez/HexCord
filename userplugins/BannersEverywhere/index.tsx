/*
 * Vencord, a Discord client mod
 * Copyright (c) 2023 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord BannersEverywhere by ImLvna and AutumnVN.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { UserProfileStore } from "@webpack/common";

const settings = definePluginSettings({
    animate: { type: OptionType.BOOLEAN, default: false, description: "Use animated banners when reduced motion is off" },
    width: { type: OptionType.SLIDER, default: 48, description: "Banner width in pixels", markers: [32,48,64,80] },
});

export default definePlugin({
    name: "BannersEverywhere",
    description: "Show a banner thumbnail beside members with cached profile data.",
    authors: [{ name: "ImLvna and AutumnVN", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance","Customisation"],
    settings,
    dependencies: ["MemberListDecoratorsAPI"],
    renderMemberListDecorator({ type, user }) {
        const { animate, width } = settings.use(["animate", "width"]);
        if (type !== "guild" || !user?.id) return null;
        const hash = UserProfileStore.getUserProfile(user.id)?.banner;
        if (!hash || !/^(?:a_)?[a-f0-9]{32}$/i.test(hash)) return null;
        const gif = animate && hash.startsWith("a_") && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const src = `https://cdn.discordapp.com/banners/${user.id}/${hash}.${gif ? "gif" : "png"}?size=128`;
        return <img alt="" loading="lazy" src={src} width={width} height={22} style={{ borderRadius: 4, objectFit: "cover" }} />;
    }
});
