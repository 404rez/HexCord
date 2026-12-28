// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { catalog21 } from "../../hexcord/catalog21";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "ScheduledMessages",
    description: "Queue up to ten session drafts with a reminder. Insert ready drafts manually.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = catalog21("ScheduledMessages"); },
    stop() { release?.(); release = undefined; }
});
