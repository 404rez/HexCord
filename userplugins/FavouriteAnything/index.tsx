// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { catalog21 } from "../../hexcord/catalog21";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "FavouriteAnything",
    description: "Collect profiles, message links and attachments in a session favorites list.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = catalog21("FavouriteAnything"); },
    stop() { release?.(); release = undefined; }
});
