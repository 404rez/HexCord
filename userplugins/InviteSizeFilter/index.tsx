/*
 * TestCord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { InviteStore, useState, useStateFromStores } from "@webpack/common";
import { codes } from "../BetterInvites/codes";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    threshold: { type: OptionType.NUMBER, default: 1000, min: 1, description: "Collapse invites to servers with at least this many members" },
    checkEmbeds: { type: OptionType.BOOLEAN, default: true, description: "Check invite links in embeds too" }
});
export function large(links: string[]) {
    return links.some(code => (InviteStore.getInvite(code)?.approximate_member_count ?? 0) >= settings.store.threshold);
}
function Filter({ links }: { links: string[]; }) {
    const [revealed, set] = useState(false);
    const matches = useStateFromStores([InviteStore], () => large(links), [links]);
    if (!matches) return null;
    return <div className={revealed ? "" : "hc-small-invites"}>
        <Button size="small" variant="secondary" onClick={() => set(!revealed)}>{revealed ? "Collapse large server invite" : "Large server invite · Reveal"}</Button>
    </div>;
}
let style: HTMLStyleElement | undefined;

export default definePlugin({
    name: "InviteSizeFilter",
    description: "Collapse messages linking to large servers using cached invite member counts. Click to reveal.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Utility", "Chat"],
    settings,
    dependencies: ["MessageAccessoriesAPI"],
    renderMessageAccessory({ message }) {
        if (!message) return null;
        let text = message.content ?? "";
        if (settings.store.checkEmbeds) for (const embed of message.embeds ?? [])
            text += " " + [embed.url, embed.rawTitle, embed.rawDescription].join(" ");
        const links = codes(text);
        return links.length ? <Filter key={message.id} links={links} /> : null;
    },
    start() {
        style = document.createElement("style");
        style.textContent = '[id^="chat-messages-"]:has(.hc-small-invites) [id^="message-content-"], [id^="chat-messages-"]:has(.hc-small-invites) [id^="message-accessories-"] > :not(:has(.hc-small-invites),.hc-small-invites){display:none!important}';
        document.head.append(style);
    },
    stop() { style?.remove(); style = undefined; }
});
