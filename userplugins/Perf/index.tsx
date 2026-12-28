// HexCord adaptation of TestCord · src/testcordplugins/vencord-perf-main/index.ts
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "@utils/types";

export default definePlugin({

    name: "Perf",
    aliases: ["vencord-perf-main"],
    description: "Avoid synchronous tooltip flushes by tracking pending visibility across state updates.",
    tags: ["Developers", "Utility"],
    authors: [
        {
            id: 579731384868798464n,
            name: "void",
        },
    ],
    patches: [{
        // The tooltip module uses flushSync to immediately push state changes which is kinda unnecessary
        // We bypass this by directly setting the state in a normal variable but still use setState to control the rendering
        find: "this.state.shouldShowTooltip!==",
        replacement: [{
            match: /\i\.flushSync\(\(\)=>\{this\.setState\(\{shouldShowTooltip:(\i)\}\)\}\)/,
            replace: (_, param) => "this.__open=" + param + ",this.setState({shouldShowTooltip:" + param + "})",
        }, {
            match: /this\.state\.shouldShowTooltip!==(\i)/,
            replace: "this.__open!==$1",
        }]
    }]
});
