// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { startCatalogTool } from "../../hexcord/catalog20";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "ViewRawVariant",
    description: "Preview message JSON with mention IDs masked and account metadata omitted.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = startCatalogTool("ViewRawVariant"); },
    stop() { release?.(); release = undefined; }
});
