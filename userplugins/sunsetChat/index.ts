// SPDX-License-Identifier: GPL-3.0-or-later
// HexCord wrapper for OpenCord's sunsetChat stylesheet.
import definePlugin from "@utils/types";

import managedStyle from "./style.css?managed";

export default definePlugin({
    name: "SunsetChat",
    description: "HexCord · Tint the chat background with a sunset gradient.",
    tags: ["Appearance"],
    authors: [{ name: "HexCord", id: 0n }],
    managedStyle
});
