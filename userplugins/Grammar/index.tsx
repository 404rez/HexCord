// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { startCatalogTool } from "../../hexcord/catalog20";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "Grammar",
    description: "Review English contractions, repeated words and punctuation inline without altering drafts.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = startCatalogTool("Grammar"); },
    stop() { release?.(); release = undefined; }
});
