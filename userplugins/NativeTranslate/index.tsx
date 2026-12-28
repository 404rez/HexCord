// SPDX-License-Identifier: GPL-3.0-or-later
// Based on OpenCord / NativeTranslate by x2b. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { copyToClipboard } from "@utils/clipboard";
import { Menu, showToast } from "@webpack/common";
import { translate } from "../../plugins/translate/utils";

const settings = definePluginSettings({
    lower: { type: OptionType.BOOLEAN, description: "Use lowercase.", default: true },
    strip: { type: OptionType.BOOLEAN, description: "Remove commas and periods except between numbers.", default: true }
});
let revision = 0;

export default definePlugin({
    name: "NativeTranslate",
    description: "Copy a casual translation of a message through your configured Translate provider.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    stop() { revision++; },
    contextMenus: {
        message(children, { message }) {
            if (!message?.content) return;
            children.push(<Menu.MenuItem id="hc-casual" label="Translate and copy casual text"
                subtext="Sends message text to the configured Translate provider."
                action={async () => {
                    const ticket = ++revision;
                    try {
                        let { text } = await translate("received", message.content);
                        if (ticket !== revision) return;
                        if (settings.store.lower) text = text.toLowerCase();
                        if (settings.store.strip) text = text.replace(/(?<!\d)[.,]|[.,](?!\d)/g, "");
                        copyToClipboard(text);
                        showToast({ text: "Copied casual translation." });
                    } catch { /* Translate reports provider failures. */ }
                }} />);
        }
    }
});
