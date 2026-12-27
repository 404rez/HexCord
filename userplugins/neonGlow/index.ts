// SPDX-License-Identifier: GPL-3.0-or-later
// HexCord wrapper for OpenCord's neonGlow stylesheet.
import definePlugin from "@utils/types";

import managedStyle from "./style.css?managed";

export default definePlugin({
    name: "NeonGlow",
    description: "HexCord · Light up links and avatars on hover.",
    tags: ["Appearance"],
    authors: [{ name: "HexCord", id: 0n }],
    managedStyle
});
