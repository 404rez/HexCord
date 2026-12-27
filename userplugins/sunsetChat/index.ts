// SPDX-License-Identifier: GPL-3.0-or-later
// PrismDock wrapper for OpenCord's sunsetChat stylesheet.
import definePlugin from "@utils/types";

import managedStyle from "./style.css?managed";

export default definePlugin({
    name: "SunsetChat",
    description: "PrismDock · Tint the chat background with a sunset gradient.",
    tags: ["Appearance"],
    authors: [{ name: "PrismDock", id: 0n }],
    managedStyle
});
