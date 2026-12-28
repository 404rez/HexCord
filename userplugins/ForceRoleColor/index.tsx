/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2023 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/
// HexCord adaptation of TestCord ForceRoleColor.
import definePlugin, { OptionType } from "@utils/types";
import { UserStore, ChannelStore } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
const color = (description: string, value = "") => ({
    type: OptionType.STRING as const, description, default: value,
    isValid: (s: string) => !s || /^#[0-9a-f]{6}$/i.test(s) || "Enter #RRGGBB"
});
const settings = definePluginSettings({
    primary: color("Main color", "#95baff"),
    secondary: color("Optional secondary shade"),
    tertiary: color("Optional third shade"),
    private: { type: OptionType.BOOLEAN, description: "Only direct and group messages", default: false }
});

export default definePlugin({
    name: "ForceRoleColor",
    description: "Override your own local chat name colors with up to three shades. Optionally limit to direct messages.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    patches: [{
        find: ".tertiaryColor,roleStyle:\"username\",includeConvenienceGlow:!0",
        replacement: {
            match: /(?<=let{author:\i,message:)(\i)(.{0,400}?)(?<=colorStrings:\i,colorRoleName:\i}=)(\i)/,
            replace: "$1$2$self.getColorsForMessages($1,$3)"
        }
    }],
    getColorsForMessages(message: any, old: any) {
        const { primary, secondary, tertiary } = settings.store;
        if (!primary || !old || !message?.author?.id || message.author.id !== UserStore.getCurrentUser()?.id) return old;
        if (settings.store.private && ![1, 3].includes(ChannelStore.getChannel(message.channel_id)?.type)) return old;
        return { ...old, colorString: primary, colorStrings: {
            primaryColor: primary, secondaryColor: secondary || undefined, tertiaryColor: tertiary || undefined
        } };
    }
});
