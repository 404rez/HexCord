// SPDX-License-Identifier: GPL-3.0-or-later
// PrismDock wrapper for OpenCord's neonGlow stylesheet.
import definePlugin from "@utils/types";

import managedStyle from "./style.css?managed";

export default definePlugin({
    name: "NeonGlow",
    description: "PrismDock · Light up links and avatars on hover.",
    tags: ["Appearance"],
    authors: [{ name: "PrismDock", id: 0n }],
    managedStyle
});
