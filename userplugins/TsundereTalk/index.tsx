// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { catalog22 } from "../../hexcord/catalog22";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "TsundereTalk",
    description: "Draft a playful stammer and denial using the selected text.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = catalog22("TsundereTalk"); },
    stop() { release?.(); release = undefined; }
});
