// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Argon / GifSources by Zarak. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, RequiredMessageOption, sendBotMessage } from "@api/Commands";
import { Button } from "@components/Button";
import { insertTextIntoChatInputBox } from "@utils/discord";
import { closeModal, Modal, openModal, RestAPI, SelectedChannelStore, showToast, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    limit: { type: OptionType.NUMBER, description: "Maximum results (1–30).", default: 12 }
});
const key = "hc-gif-source";
let ticket = 0;
function close() { ticket++; closeModal(key); }
function allowed(value: unknown): value is string {
    if (typeof value !== "string") return false;
    try {
        const url = new URL(value);
        return url.protocol === "https:" && !url.username && !url.password && !url.port &&
            /^(?:(?:media\d*\.)?(?:tenor|giphy|klipy)\.com|(?:media|images-ext-\d+)\.discordapp\.net|cdn\.discordapp\.com)$/.test(url.hostname);
    } catch { return false; }
}

export default definePlugin({
    name: "GifSources",
    description: "Search Discord GIFs with /gifsearch and insert a selected result into your draft.",
    authors: [{ name: "Zarak", id: 0n }],
    tags: ["Commands", "Media"],
    settings,
    dependencies: ["CommandsAPI"],
    stop: close,
    flux: { LOGOUT: close },
    commands: [{
        name: "gifsearch",
        description: "Search the Discord GIF service. Leave blank for trending GIFs.",
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [{ name: "query", description: "Search phrase", type: ApplicationCommandOptionType.STRING }],
        async execute(args, { channel }) {
            const q = findOption(args, "query", "").trim().slice(0, 100);
            const limit = Math.max(1, Math.min(30, settings.store.limit));
            const id = ++ticket;
            const owner = UserStore.getCurrentUser()?.id;
            try {
                const { body } = await RestAPI.get({
                    url: q ? "/gifs/search" : "/gifs/trending-gifs",
                    query: { ...(q ? { q } : {}), limit, media_format: "gif" }
                });
                if (id !== ticket || channel.id !== SelectedChannelStore.getChannelId() || owner !== UserStore.getCurrentUser()?.id) return;
                const rows = Array.isArray(body) ? body.filter(row => allowed(row?.src)).slice(0, limit) : [];
                if (!rows.length) return showToast({ text: "No supported GIF results." });
                openModal(props => <Modal {...props} title={q || "Trending GIFs"} size="md">
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))", gap: 8 }}>
                        {rows.map(({ src, title, gif_src }, i) => <button key={i} style={{ cursor: "pointer" }}
                            onClick={() => {
                                if (id !== ticket || channel.id !== SelectedChannelStore.getChannelId() || owner !== UserStore.getCurrentUser()?.id) return;
                                props.onClose();
                                insertTextIntoChatInputBox(src + " ");
                            }}>
                            <img loading="lazy" referrerPolicy="no-referrer" alt={title || "GIF " + (i + 1)}
                                src={allowed(gif_src) ? gif_src : src} style={{ objectFit: "contain", width: "100%", height: 110 }} />
                        </button>)}
                    </div>
                </Modal>, { modalKey: key });
            } catch { if (id === ticket) showToast({ text: "Discord GIF search unavailable.", variant: "critical" }); }
        }
    }]
});
