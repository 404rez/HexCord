// SPDX-License-Identifier: GPL-3.0-or-later
// PrismDock wrapper for OpenCord's compactCompose stylesheet.
import definePlugin from "@utils/types";

import managedStyle from "./style.css?managed";

export default definePlugin({
    name: "CompactCompose",
    description: "PrismDock · Keep the composer small and fade accessory buttons until focus.",
    tags: ["Appearance"],
    authors: [{ name: "PrismDock", id: 0n }],
    managedStyle
});
