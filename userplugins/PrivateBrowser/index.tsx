// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { catalog22 } from "../../hexcord/catalog22";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "PrivateBrowser",
    description: "Open a DuckDuckGo search for selected text. Uses the default browser session.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = catalog22("PrivateBrowser"); },
    stop() { release?.(); release = undefined; }
});
