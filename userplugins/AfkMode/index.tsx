// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { catalog21 } from "../../hexcord/catalog21";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "AfkMode",
    description: "Prepare an away reply with a relative return time 30 minutes from now.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = catalog21("AfkMode"); },
    stop() { release?.(); release = undefined; }
});
