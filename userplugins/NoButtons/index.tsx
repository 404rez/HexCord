/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord NoButtons.
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";

const toggle = (description: string, value = false) => ({
    type: OptionType.BOOLEAN as const, description, default: value, onChange: render
});
const settings = definePluginSettings({
    help: toggle("Hide help", true),
    popout: toggle("Hide popout"),
    boost: toggle("Hide boost", true),
    apps: toggle("Hide app launcher"),
    emoji: toggle("Hide emoji picker"),
    gift: toggle("Hide gift"),
    gif: toggle("Hide GIF picker"),
    sticker: toggle("Hide sticker picker")
});
let sheet: HTMLStyleElement | undefined;
function render() {
    if (!sheet) return;
    const s = settings.store;
    const selectors = [
        s.help && ':is(header,[class*="toolbar_"],[class*="trailing_"]) :is([aria-label="Help"],[aria-label="Help & Support"],[aria-label="Open Help"])',
        s.popout && ':is(header,[class*="toolbar_"]) :is([aria-label="Popout chat"],[aria-label="Pop Out" i])',
        s.boost && ':is([aria-label="Boost this server" i],[aria-label="Boost"])',
        s.apps && '[class*="channelTextArea"] :is([aria-label="Apps"],[aria-label="Launch App"],[aria-label="App Launcher"])',
        s.emoji && '[class*="channelTextArea"] :is([aria-label="Select Emoji" i],[class*="emojiButton_"])',
        s.gift && '[class*="channelTextArea"] :is([aria-label*="gift" i],[class*="giftButton"])',
        s.gif && '[class*="channelTextArea"] [aria-label*="GIF picker" i]',
        s.sticker && '[class*="channelTextArea"] [aria-label*="sticker picker" i]'
    ].filter(Boolean);
    sheet.textContent = selectors.length ? selectors.join(",") + "{display:none!important}" : "";
}
export default definePlugin({
    name: "NoButtons",
    description: "Individually hide popout, help, boost, apps, emoji, gift, sticker and GIF controls.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Appearance"],
    settings,
    start() { sheet ??= document.createElement("style"); document.head.append(sheet); render(); },
    stop() { sheet?.remove(); sheet = undefined; }
});
