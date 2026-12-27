// SPDX-License-Identifier: GPL-3.0-or-later
// HexCord wrapper for OpenCord's pastelMentions stylesheet.
import definePlugin from "@utils/types";

import managedStyle from "./style.css?managed";

export default definePlugin({
    name: "PastelMentions",
    description: "HexCord · Highlight mentions with a two-color gradient.",
    tags: ["Appearance"],
    authors: [{ name: "HexCord", id: 0n }],
    managedStyle
});
