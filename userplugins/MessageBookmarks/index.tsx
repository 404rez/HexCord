// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { startCatalogTool } from "../../hexcord/catalog20";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "MessageBookmarks",
    description: "Keep ten session-only bookmarks and jump to them from the same channel.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = startCatalogTool("MessageBookmarks"); },
    stop() { release?.(); release = undefined; }
});
