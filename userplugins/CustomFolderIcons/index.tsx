/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2024 sadan
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import { Menu, showToast } from "@webpack/common";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    icons: { type: OptionType.CUSTOM, default: {} as Record<string, string> },
    size: { type: OptionType.NUMBER, min: 40, max: 100, default: 85, description: "Icon size as a percentage of the folder" }
});
let generation = 0;
function choose(id: string) {
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "image/png";
    const token = generation;
    picker.onchange = async () => {
        const file = picker.files?.[0];
        if (!file || generation !== token) return;
        try {
            if (file.type !== "image/png" || file.size > 256 * 1024) throw Error();
            const bitmap = await createImageBitmap(file);
            const canvas = document.createElement("canvas");
            canvas.width = canvas.height = 96;
            try { canvas.getContext("2d")!.drawImage(bitmap, 0, 0, 96, 96); }
            finally { bitmap.close(); }
            if (generation === token) settings.store.icons = { ...settings.store.icons, [id]: canvas.toDataURL("image/png") };
        } catch { showToast({ text: "Choose a PNG up to 256 KB.", variant: "critical" }); }
    };
    picker.click();
}
function Icon({ id, original }: { id: string; original: React.ReactNode; }) {
    const { icons, size } = settings.use(["icons", "size"]);
    const src = icons[id];
    if (!src?.startsWith("data:image/png;base64,")) return original;
    return <img alt="" src={src} style={{ width: size + "%", height: size + "%", objectFit: "contain" }} />;
}

export default definePlugin({
    name: "CustomFolderIcons",
    description: "Choose a local PNG for a server folder from its right-click menu.",
    authors: [{ name: "sadan", id: 0n }],
    tags: ["Utility", "Servers"],
    settings,
    contextMenus: {
        "guild-context"(children, { folderId }) {
            if (folderId == null) return;
            children.push(<Menu.MenuItem id="hc-folder-icon" label="Choose local folder PNG" action={() => choose(String(folderId))} />);
            if (settings.store.icons[folderId]) children.push(<Menu.MenuItem id="hc-folder-default" label="Reset folder icon" action={() => {
                const next = { ...settings.store.icons };
                delete next[folderId];
                settings.store.icons = next;
            }} />);
        }
    },
    patches: [{
        find: "#{intl::GUILD_FOLDER_TOOLTIP_A11Y_LABEL}",
        replacement: {
            match: /(\(0,\i\.jsx\)\(\i,\{folderNode:(\i),hovered:\i,sorting:\i\}\))/,
            replace: "$self.renderIcon($2.id,$1)"
        }
    }],
    renderIcon(id: string, original: React.ReactNode) { return <Icon id={id} original={original} />; },
    stop() { generation++; }
});
