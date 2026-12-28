// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { catalog21 } from "../../hexcord/catalog21";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "NoNitroUpsell",
    description: "Hide promotional upsell panels and Try Nitro shortcuts.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = catalog21("NoNitroUpsell"); },
    stop() { release?.(); release = undefined; }
});
