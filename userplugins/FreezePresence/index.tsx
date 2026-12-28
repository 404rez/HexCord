// HexCord adaptation of OpenCord · src/testcordplugins/freezePresence/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "@utils/types";
let frozen = false;
export default definePlugin({
    name: "FreezePresence",
    description: "Reduce status-driven reordering in the member list while keeping row and channel changes.",
    authors: [{ name: "nnenaza", id: 0n }],
    patches: [
        {
            find: "e.channel.id!==this.props.channel.id||e.version!==this.props.version",
            replacement: {
                match: /shouldComponentUpdate\((\i)\)\{return \i\.channel\.id!==this\.props\.channel\.id\|\|\i\.version!==this\.props\.version\|\|\i\.groups\.length!==this\.props\.groups\.length\}/,
                replace: "shouldComponentUpdate($1){if($self.isFrozen())return $1.channel.id!==this.props.channel.id||$1.rows!==this.props.rows;return $1.channel.id!==this.props.channel.id||$1.version!==this.props.version||$1.groups.length!==this.props.groups.length}"
            }

        }
    ],
    isFrozen: () => frozen,
    start() { frozen = true; },
    stop() { frozen = false; }
});
