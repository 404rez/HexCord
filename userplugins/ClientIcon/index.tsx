/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Illegalcord ClientIcon.
import definePlugin, { OptionType } from "@utils/types";
import { showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
let icon: HTMLLinkElement | undefined, reader: FileReader | undefined;
const settings = definePluginSettings({
    image: { type: OptionType.CUSTOM, default: "" },
    picker: { type: OptionType.COMPONENT, component: () => <div style={{ color: "var(--text-normal)" }}>
        <label>Tab icon (PNG, 128 KB maximum)
            <input type="file" accept="image/png" onChange={event => {
                const f = event.currentTarget.files?.[0];
                if (!f) return;
                reader?.abort();
                if (f.type !== "image/png" || f.size > 131072) return showToast({ text: "Choose a PNG up to 128 KB" });
                const current = reader = new FileReader();
                current.onload = () => {
                    const value = String(current.result);
                    if (!value.startsWith("data:image/png;base64,iVBORw0KGgo")) return showToast({ text: "Invalid PNG" });
                    settings.store.image = value;
                    render();
                };
                current.onerror = () => showToast({ text: "Could not read the file" });
                current.readAsDataURL(f);
            }}/>
        </label>
        <Button onClick={() => { reader?.abort(); settings.store.image = ""; render(); }}>Restore Discord icon</Button>
    </div> }
});
function render() {
    icon?.remove();
    const url = settings.store.image;
    if (!icon || !/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(url)) return;
    icon.rel = "icon";
    icon.type = "image/png";
    icon.href = url;
    document.head.append(icon);
}

export default definePlugin({
    name: "ClientIcon",
    description: "Use a local PNG for Discord’s browser tab icon. Leaves native launchers and the in-app Home logo alone.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    start() { icon ??= document.createElement("link"); render(); },
    stop() { reader?.abort(); reader = undefined; icon?.remove(); icon = undefined; }
});
