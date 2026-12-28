// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { catalog22 } from "../../hexcord/catalog22";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "ServerCloner",
    description: "Export a reference blueprint of visible channels and categories. Does not create servers.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = catalog22("ServerCloner"); },
    stop() { release?.(); release = undefined; }
});
