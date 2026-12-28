// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { startCatalogTool } from "../../hexcord/catalog20";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "RepeatMessages",
    description: "Insert a quoted copy of a message into the active draft for review.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = startCatalogTool("RepeatMessages"); },
    stop() { release?.(); release = undefined; }
});
