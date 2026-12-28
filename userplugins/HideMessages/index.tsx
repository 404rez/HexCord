// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Equicord / HideMessages by yash. Copyright 2024–2026 Vendicated and contributors.
import definePlugin from "@utils/types";
import { Menu } from "@webpack/common";

const hidden = new Set<string>();
let style: HTMLStyleElement | undefined;

function update() {
    if (style) style.textContent = [...hidden].map(selector => selector + "{display:none!important}").join("\n");
}

function reset() {
    hidden.clear();
    update();
}

function options(selector: string, label: string) {
    return <Menu.MenuItem id="hc-hide" label="Hide locally" action={() => {
        hidden.add(selector);
        update();
    }} subtext={label} />;
}

export default definePlugin({
    name: "HideMessages",
    description: "Temporarily hide individual messages or DM list entries from their menus.",
    authors: [{ name: "yash", id: 0n }],
    tags: ["Chat", "Privacy"],
    start() {
        style = document.createElement("style");
        document.head.append(style);
    },
    stop() {
        reset();
        style?.remove();
        style = undefined;
    },
    flux: { LOGOUT: reset },
    contextMenus: {
        message(children, { message }) {
            if (!/^\d+$/.test(message?.channel_id) || !/^\d+$/.test(message?.id)) return;
            children.push(options("#chat-messages-" + message.channel_id + "-" + message.id, "Only on this device"));
            if (hidden.size) children.push(<Menu.MenuItem id="hc-restore" label="Restore hidden messages and DMs" action={reset} />);
        },
        "user-context"(children, { channel }) {
            if (!channel?.isDM?.() || !/^\d+$/.test(channel.id)) return;
            children.push(options('li:has(> div > a[href="/channels/@me/' + channel.id + '"]),li[data-list-item-id$="___' + channel.id + '"]', "DM list entry"));
            if (hidden.size) children.push(<Menu.MenuItem id="hc-restore" label="Restore hidden messages and DMs" action={reset} />);
        }
    }
});
