// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Argon / ExportMessages by veygax and dat_insanity. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { saveFile } from "@utils/web";
import { Menu } from "@webpack/common";

const settings = definePluginSettings({
    embeds: { type: OptionType.BOOLEAN, description: "Include embed titles and descriptions.", default: true },
    attachments: { type: OptionType.BOOLEAN, description: "Include attachment filenames without download links.", default: true },
    author: { type: OptionType.BOOLEAN, description: "Include the author’s username.", default: true }
});

export default definePlugin({
    name: "ExportMessages",
    description: "Save an individual message with its timestamp, attachment names and embed text from the message menu.",
    authors: [{ name: "veygax and dat_insanity", id: 0n }],
    tags: ["Chat", "Utility"],
    settings,
    contextMenus: {
        message(children, { message }) {
            if (!message || message.blocked || message.state !== "SENT") return;
            children.push(<Menu.MenuItem id="hc-export-message" label="Save message as text" action={() => {
                const { author, attachments, embeds } = settings.store;
                const lines = ["[" + message.timestamp.toISOString() + "]" + (author ? " " + message.author.username : ""), message.content];
                if (attachments) for (const file of message.attachments ?? []) lines.push("Attachment: " + file.filename);
                if (embeds) for (const entry of message.embeds ?? [])
                    lines.push(entry.rawTitle ?? entry.title ?? "", entry.rawDescription ?? entry.description ?? "");
                saveFile(new File([lines.filter(Boolean).join("\n")], "message-" + message.id + ".txt", { type: "text/plain;charset=utf-8" }));
            }} />);
        }
    }
});
