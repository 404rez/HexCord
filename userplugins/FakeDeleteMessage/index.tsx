// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { catalog21 } from "../../hexcord/catalog21";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "FakeDeleteMessage",
    description: "Temporarily hide message text locally and restore it from another message.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = catalog21("FakeDeleteMessage"); },
    stop() { release?.(); release = undefined; }
});
