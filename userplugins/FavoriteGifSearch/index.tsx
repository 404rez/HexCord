/*
 * Vencord, a Discord client mod
 * Copyright (c) 2023 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of OpenCord FavoriteGifSearch by Aria.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { copyWithToast } from "@utils/discord";
import { UserSettingsProtoStore } from "@webpack/common";

const settings = definePluginSettings({
    domain: { type: OptionType.BOOLEAN, default: true, description: "Search domains as well as file paths" },
    fuzzy: { type: OptionType.BOOLEAN, default: true, description: "Match characters in order even when separated" },
});

let modal: HTMLDialogElement | undefined;

function close() {
    modal?.remove();
    modal = undefined;
}

function open(event: KeyboardEvent) {
    if (event.code !== "KeyG" || !event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey || event.repeat) return;
    event.preventDefault();
    if (modal) return close();
    const favorites = UserSettingsProtoStore.frecencyWithoutFetchingLatest?.favoriteGifs?.gifs ?? {};
    const links: { url: string; label: string; }[] = [];
    for (const raw of Object.keys(favorites)) {
        if (!URL.canParse(raw)) continue;
        const url = new URL(raw);
        if (url.protocol !== "https:" || url.username || url.password) continue;
        const label = (settings.store.domain ? url.hostname + " " : "") + url.pathname.replace(/%20|[_-]/g, " ");
        links.push({ url: raw, label });
    }
    modal = document.body.appendChild(document.createElement("dialog"));
    modal.setAttribute("aria-label", "Favorite GIF search");
    modal.style.cssText = "background:#191a1d;color:#eef0f4;padding:18px;border:1px solid #44474c;border-radius:12px;width:min(440px,85vw);max-height:70vh";
    const input = document.createElement("input");
    input.type = "search";
    input.placeholder = "Search favorite GIFs";
    input.setAttribute("aria-label", input.placeholder);
    input.style.cssText = "background:#101113;color:inherit;width:100%;padding:10px;border-radius:6px;box-sizing:border-box";
    const list = document.createElement("div");
    function render() {
        const query = input.value.toLowerCase().trim();
        list.replaceChildren();
        const matches = links.filter(({ label }) => {
            const text = label.toLowerCase();
            if (!settings.store.fuzzy) return text.includes(query);
            let index = 0;
            for (const character of query) {
                index = text.indexOf(character, index);
                if (index < 0) return false;
                index++;
            }
            return true;
        });
        list.textContent = matches.length ? `${matches.length} matches · Select a link to copy` : "No matching favorites";
        for (const { url, label } of matches.slice(0, 100)) {
            const button = list.appendChild(document.createElement("button"));
            button.textContent = label;
            button.style.cssText = "display:block;width:100%;text-align:left;color:inherit;padding:9px;overflow-wrap:anywhere;cursor:pointer";
            button.onclick = () => { copyWithToast(url); close(); };
        }
    }
    const dismiss = document.createElement("button");
    dismiss.textContent = "Close";
    dismiss.style.cssText = "color:inherit;cursor:pointer;padding:8px";
    dismiss.onclick = close;
    modal.append(input, dismiss, list);
    input.oninput = render;
    modal.oncancel = close;
    render();
    modal.showModal();
    input.focus();
}

export default definePlugin({
    name: "FavoriteGifSearch",
    description: "Press Alt+Shift+G to search favorite GIF links and copy a result.",
    authors: [{ name: "Aria", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Media","Shortcuts"],
    settings,
    flux: { LOGOUT: close },
    start() { window.addEventListener("keydown", open); },
    stop() {
        window.removeEventListener("keydown", open);
        close();
    }
});
