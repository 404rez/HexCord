// SPDX-License-Identifier: GPL-3.0-or-later
// PrismDock wrapper for OpenCord's vaporScrollbar stylesheet.
import definePlugin from "@utils/types";

import managedStyle from "./style.css?managed";

export default definePlugin({
    name: "VaporScrollbar",
    description: "PrismDock · Use gradient scrollbar handles.",
    tags: ["Appearance"],
    authors: [{ name: "PrismDock", id: 0n }],
    managedStyle
});
