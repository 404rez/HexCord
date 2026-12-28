// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { startCatalogTool } from "../../hexcord/catalog20";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "ImageSearch",
    description: "Send an individual image attachment URL to TinEye or Yandex from the message menu.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = startCatalogTool("ImageSearch"); },
    stop() { release?.(); release = undefined; }
});
