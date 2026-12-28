// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { catalog21 } from "../../hexcord/catalog21";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "FullUserInChatbox",
    description: "Draft the author’s display name and profile link together.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = catalog21("FullUserInChatbox"); },
    stop() { release?.(); release = undefined; }
});
