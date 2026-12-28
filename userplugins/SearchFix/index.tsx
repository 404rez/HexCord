/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2024 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import definePlugin from "@utils/types";

// Adapted for HexCord from Equicord / src/equicordplugins/searchFix/index.tsx
export default definePlugin({
    name: "SearchFix",
    description: "Restart searches from the opposite end when the page offset exceeds 5,000.",
    tags: ["Utility"],
    authors: [{ name: "Jaxx", id: 0n }],
    patches: [
        {
            find: '"SearchQueryStore";',
            replacement: {
                match: /\i\.searchResultsQuery=(\i)/,
                replace: "$&,$self.main($1)"
            }
        },
    ],
    main(query?: { offset: number; sort_order?: string; }) {
        if (!query || !Number.isFinite(query.offset) || query.offset <= 5000) return;
        query.sort_order = query.sort_order === "asc" ? "desc" : "asc";
        query.offset = 0;
    }
});
