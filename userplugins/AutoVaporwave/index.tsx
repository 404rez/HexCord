// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { catalog21 } from "../../hexcord/catalog21";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "AutoVaporwave",
    description: "Draft a fullwidth version of a message without changing ordinary outgoing messages.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = catalog21("AutoVaporwave"); },
    stop() { release?.(); release = undefined; }
});
