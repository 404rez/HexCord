// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Endcord / SurfaceTranslate by Endcord contributors. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { Menu, Alerts } from "@webpack/common";
import { translate } from "../../plugins/translate/utils";

const settings = definePluginSettings({
    topics: { type: OptionType.BOOLEAN, description: "Include channel topics.", default: true },
    original: { type: OptionType.BOOLEAN, description: "Also show the original text.", default: true }
});
let revision = 0;

export default definePlugin({
    name: "SurfaceTranslate",
    description: "Translate a channel name and topic on demand using the configured Translate provider.",
    authors: [{ name: "Endcord contributors", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    stop() { revision++; },
    contextMenus: {
        "channel-context"(children, { channel }) {
            if (!channel?.guild_id || !channel.name) return;
            const source = [channel.name.replaceAll("-", " "), settings.store.topics && channel.topic].filter(Boolean).join("\n");
            children.push(<Menu.MenuItem id="hc-surface" label="Translate channel details"
                subtext="Sends name and enabled topic to the Translate provider."
                action={async () => {
                    const ticket = ++revision;
                    try {
                        const { text } = await translate("received", source);
                        if (ticket === revision) Alerts.show({
                            title: "Channel translation",
                            body: <div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{text}{settings.store.original && "\n\n" + source}</div>
                        });
                    } catch { /* Translate reports provider failures. */ }
                }} />);
        }
    }
});
