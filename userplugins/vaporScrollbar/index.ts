// SPDX-License-Identifier: GPL-3.0-or-later
// HexCord wrapper for OpenCord's vaporScrollbar stylesheet.
import definePlugin from "@utils/types";

import managedStyle from "./style.css?managed";

export default definePlugin({
    name: "VaporScrollbar",
    description: "HexCord · Use gradient scrollbar handles.",
    tags: ["Appearance"],
    authors: [{ name: "HexCord", id: 0n }],
    managedStyle
});
