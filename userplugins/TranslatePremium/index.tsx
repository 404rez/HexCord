// SPDX-License-Identifier: GPL-3.0-or-later
import definePlugin from "@utils/types";
import { catalog21 } from "../../hexcord/catalog21";

let release: (()=>void) | undefined;
export default definePlugin({
    name: "TranslatePremium",
    description: "Open selected message text in Google Translate for Spanish, French, German or Japanese.",
    authors: [{ name: "HexCord", id: 0n }],
    dependencies: ["MessageAccessoriesAPI"],
    start() { release = catalog21("TranslatePremium"); },
    stop() { release?.(); release = undefined; }
});
