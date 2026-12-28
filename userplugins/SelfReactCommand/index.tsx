// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { catalog22 } from "../../hexcord/catalog22";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "SelfReactCommand",
    description: "Draft a row of reaction emoji found on a message.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = catalog22("SelfReactCommand"); },
    stop() { release?.(); release = undefined; }
});
