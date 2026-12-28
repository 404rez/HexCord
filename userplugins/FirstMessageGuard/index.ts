// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted from TestCord by d12w. Copyright 2026 Vendicated and contributors.
import definePlugin from "@utils/types";
import { composer } from "../../prismdock/composer";

export default definePlugin({
    name: "FirstMessageGuard",
    description: "Confirm the first send on each visit to a conversation.",
    authors: [{ name: "HexCord", id: 0n }],
    tags: ["Chat", "Privacy"],
    dependencies: ["MessageEventsAPI"],
    ...composer("first", label => "This is your first message since entering " + label + ".")
});
