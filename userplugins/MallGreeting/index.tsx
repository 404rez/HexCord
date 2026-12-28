// HexCord adaptation of OpenCord · src/mallcordplugins/mallGreeting/index.ts
/*
 * MallCord, a vaporwave-inspired Discord client mod
 * Copyright (c) 2026 unfamiliardev
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { showToast } from "@webpack/common";
const settings = definePluginSettings({
    greeting: { type: OptionType.STRING, default: "Welcome back to HexCord", description: "Startup greeting" }
});

export default definePlugin({
    name: "MallGreeting",
    description: "Show a customizable greeting when the client starts.",
    authors: [{ name: "Sharp", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settings,
    start() { showToast({ text: settings.store.greeting.trim().slice(0,200) || "Welcome back" }); }
});
