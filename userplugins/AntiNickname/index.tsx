// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { catalog21 } from "../../hexcord/catalog21";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "AntiNickname",
    description: "Compare an author’s server nickname, global display name and username.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = catalog21("AntiNickname"); },
    stop() { release?.(); release = undefined; }
});
