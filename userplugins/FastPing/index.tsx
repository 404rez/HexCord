// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Esharq / FastPing by Esharq contributors. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { insertTextIntoChatInputBox } from "@utils/discord";
import { Menu } from "@webpack/common";

const settings = definePluginSettings({
    trailingSpace: { type: OptionType.BOOLEAN, description: "Leave a space after the mention.", default: true }
});

export default definePlugin({
    name: "FastPing",
    description: "Insert a selected numeric user ID as a mention from the draft context menu.",
    authors: [{ name: "Esharq contributors", id: 0n }],
    tags: ["Chat"],
    settings,
    contextMenus: {
        "textarea-context"(children) {
            const id = window.getSelection()?.toString().trim();
            if (!id || !/^[1-9]\d{14,20}$/.test(id)) return;
            children.push(<Menu.MenuItem id="hc-fast-ping" label={"Mention " + id}
                action={() => insertTextIntoChatInputBox("<@" + id + ">" + (settings.store.trailingSpace ? " " : ""))} />);
        }
    }
});
