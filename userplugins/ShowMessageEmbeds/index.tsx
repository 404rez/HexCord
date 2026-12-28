// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Equicord / ShowMessageEmbeds by Suffocate. Copyright 2024–2026 Vendicated and contributors.
import definePlugin from "@utils/types";
import { closeModal, Constants, Menu, Modal, openModal, RestAPI, showToast } from "@webpack/common";

let generation = 0;
const modals = new Set<string>();

function clear() {
    generation++;
    modals.forEach(id => closeModal(id));
    modals.clear();
}

function valid(href: unknown) {
    if (typeof href !== "string" || href.length > 2000) return false;
    try {
        const url = new URL(href);
        return url.protocol === "https:" && !url.username && !url.password && !url.port
            && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname)
            && !/(?:^|\.)(?:localhost|local|internal)$/i.test(url.hostname);
    } catch { return false; }
}

const field = (value: unknown) => typeof value === "string" ? value.slice(0, 600) : "";

async function preview(href: string) {
    const token = ++generation;
    try {
        const endpoint = Constants.Endpoints.UNFURL_EMBED_URLS;
        if (typeof endpoint !== "string" || !endpoint.startsWith("/")) throw Error("No preview endpoint");
        const response = await RestAPI.post({ url: endpoint, body: { urls: [href] } });
        if (generation !== token) return;
        const embed = response.body?.embeds?.[0];
        const title = field(embed?.title);
        const description = field(embed?.description);
        const photo = embed?.thumbnail?.proxy_url || embed?.image?.proxy_url;
        const image = typeof photo === "string" && /^https:\/\/(?:images-ext-\d+|media)\.discordapp\.net\//i.test(photo) ? photo : "";
        if (!title && !description && !image) return showToast({ text: "Discord found no preview." });
        const id = openModal(props => (
            <Modal {...props} title={new URL(href).hostname} actions={[{ text: "Close", variant: "secondary", onClick: props.onClose }]}>
                <div style={{ overflowWrap: "anywhere", color: "var(--text-normal)" }}>
                    {title && <strong>{title}</strong>}
                    {description && <p>{description}</p>}
                    {image && <img alt="" src={image} style={{ maxWidth: "100%", maxHeight: 280 }} />}
                </div>
            </Modal>
        ), { onCloseCallback: () => { modals.delete(id); } });
        modals.add(id);
    } catch {
        if (generation === token) showToast({ text: "Discord preview unavailable.", variant: "critical" });
    }
}

export default definePlugin({
    name: "ShowMessageEmbeds",
    description: "Preview a link locally from its message menu using Discord’s embed lookup.",
    authors: [{ name: "Suffocate", id: 0n }],
    tags: ["Chat", "Media"],
    contextMenus: {
        message(children, { message, itemHref, itemSrc }) {
            if (!message || itemSrc || !valid(itemHref)) return;
            children.push(<Menu.MenuItem id="hc-embed-preview" label="Show local link preview"
                subtext="Send this link to Discord for preview" action={() => preview(itemHref)} />);
        }
    },
    flux: { LOGOUT: clear },
    stop: clear
});
