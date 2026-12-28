// SPDX-License-Identifier: GPL-3.0-or-later
// Based on Equicord / FixFileExtensions by thororen. Copyright 2024–2026 Vendicated and contributors.
import definePlugin from "@utils/types";
import type { CloudUpload } from "@vencord/discord-types";

// Match equivalent containers only. Changing a suffix does not transcode media.
const aliases = new Map([
    ["jpeg", "jpg"], ["jpe", "jpg"], ["jif", "jpg"], ["jfi", "jpg"],
    ["pjpeg", "jpg"], ["pjp", "jpg"], ["oga", "ogg"], ["ogv", "ogg"],
    ["ogx", "ogg"], ["qt", "mov"], ["movie", "mov"]
]);

export default definePlugin({
    name: "FixFileExtensions",
    description: "Normalize equivalent JPEG, Ogg and QuickTime filename extensions on upload.",
    authors: [{ name: "thororen", id: 0n }],
    tags: ["Media", "Utility"],
    patches: [{
        find: "async uploadFiles(",
        replacement: {
            match: /async uploadFiles\((\i)\){/,
            replace: "$&$1.forEach($self.normalize);"
        }
    }],
    normalize(upload: CloudUpload) {
        const name = upload?.filename;
        if (!name || name.lastIndexOf(".") <= 0 || /\.tar\./i.test(name)) return;
        const dot = name.lastIndexOf(".");
        const alias = aliases.get(name.slice(dot + 1).toLowerCase());
        if (alias) upload.filename = name.slice(0, dot + 1) + alias;
    }
});
