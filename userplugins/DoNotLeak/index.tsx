// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { catalog21 } from "../../hexcord/catalog21";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "DoNotLeak",
    description: "Blur chosen message text locally for screenshots. This does not remove the text.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = catalog21("DoNotLeak"); },
    stop() { release?.(); release = undefined; }
});
