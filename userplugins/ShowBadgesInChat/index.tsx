/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    maximum: { type: OptionType.NUMBER, description: "Maximum badges per author (1–11).", default: 4 },
    houses: { type: OptionType.BOOLEAN, description: "Include HypeSquad house badges.", default: true }
});

const discordBadges: readonly [number, string, string][] = Object.freeze([
    [0, "Discord Staff", "5e74e9b61934fc1f67c65515d1f7e60d"],
    [1, "Partnered Server Owner", "3f9748e53446a137a052f3454e2de41e"],
    [2, "HypeSquad Events", "bf01d1073931f921909045f3a39fd264"],
    [6, "HypeSquad Bravery", "8a88d63823d8a71cd5e390baa45efa02"],
    [7, "HypeSquad Brilliance", "011940fd013da3f7fb926e4a1cd2e618"],
    [8, "HypeSquad Balance", "3aa41de486fa12454c3761e8e223442e"],
    [3, "Discord Bug Hunter", "2717692c7dca7289b35297368a940dd0"],
    [14, "Discord Bug Hunter", "848f79194d4be5ff5f81505cbd0ce1e6"],
    [17, "Early Verified Bot Developer", "6df5892e0f35b051f8b61eace34f4967"],
    [9, "Early Supporter", "7060786766c9c840eb3019e725d2b358"],
    [18, "Moderator Programs Alumni", "fee1624003e2fee35cb398e125dc479b"]
]);

// Adapted for HexCord from Equicord / src/equicordplugins/showBadgesInChat/index.tsx
export default definePlugin({
    name: "ShowBadgesInChat",
    authors: [{ name: "Inbestigator and KrystalSkull", id: 0n }],
    description: "Show public Discord profile badges next to message authors.",
    dependencies: ["MessageDecorationsAPI"],
    tags: ["Appearance", "Chat"],
    settings,
    renderMessageDecoration({ message }) {
        const { maximum, houses } = settings.use(["maximum", "houses"]);
        const flags = message.author?.publicFlags ?? 0;
        const badges = discordBadges.filter(([bit]) => (flags & (1 << bit)) && (houses || bit < 6 || bit > 8))
            .slice(0, Math.max(1, Math.min(11, maximum)));
        return badges.length ? <span style={{ display: "inline-flex", gap: 2 }}>
            {badges.map(([bit, title, hash]) => <img key={bit} title={title} alt={title} width={16} height={16}
                loading="lazy" src={"https://cdn.discordapp.com/badge-icons/" + hash + ".png"} />)}
        </span> : null;
    }
});
