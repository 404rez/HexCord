// SPDX-License-Identifier: GPL-3.0-or-later
// HexCord wrapper for OpenCord's compactCompose stylesheet.
import definePlugin from "@utils/types";

import managedStyle from "./style.css?managed";

export default definePlugin({
    name: "CompactCompose",
    description: "HexCord · Keep the composer small and fade accessory buttons until focus.",
    tags: ["Appearance"],
    authors: [{ name: "HexCord", id: 0n }],
    managedStyle
});
