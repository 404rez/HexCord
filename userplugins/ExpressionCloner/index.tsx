// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { catalog22 } from "../../hexcord/catalog22";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "ExpressionCloner",
    description: "Save a server emoji reference sheet with CDN links.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = catalog22("ExpressionCloner"); },
    stop() { release?.(); release = undefined; }
});
