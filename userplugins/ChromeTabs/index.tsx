// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { catalog22 } from "../../hexcord/catalog22";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "ChromeTabs",
    description: "Keep a session list of message tabs and jump back to them.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = catalog22("ChromeTabs"); },
    stop() { release?.(); release = undefined; }
});
