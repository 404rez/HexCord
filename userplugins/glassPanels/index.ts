// SPDX-License-Identifier: GPL-3.0-or-later
// HexCord wrapper for OpenCord's glassPanels stylesheet.
import definePlugin from "@utils/types";

import managedStyle from "./style.css?managed";

export default definePlugin({
    name: "GlassPanels",
    description: "HexCord · Give side panels a translucent violet background.",
    tags: ["Appearance"],
    authors: [{ name: "HexCord", id: 0n }],
    managedStyle
});
