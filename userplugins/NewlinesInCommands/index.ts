/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "@utils/types";

// Adapted from TestCord · src/testcordplugins/vc-NewlinesInCommands/index.tsx
export default definePlugin({
    name: "NewlinesInCommands",
    description: "Use Shift+Enter for line breaks in command inputs.",
    tags: ["Chat", "Commands"],
    authors: [{ name: "x2b", id: 0n }],

    patches: [
        {
            find: '"italics"),!0;',
            replacement: [
                {
                    match: /case (\i\.\i)\.TAB:if\(null!=(\i).selection&&\i\((\i)(?=.{0,300}(\i\.\i\.insertText))/,
                    replace: (orig, keys, editor, event, insertText) => {
                        return `case ${keys}.ENTER:
                                    if(${event}.shiftKey){
                                        ${event}.preventDefault();
                                        ${event}.stopPropagation();
                                        ${insertText}(${editor},'\\n');
                                        return true;
                                    }
                                    break;
                                ${orig}`;
                    }
                }
            ]
        },
    ],

});
