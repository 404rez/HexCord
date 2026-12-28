/*
 * Endcord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { definePluginSettings } from "@api/Settings";
import { useEffect } from "@webpack/common";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    key: { type: OptionType.STRING, default: "Enter", description: "Keyboard key, such as Enter or s" },
    shift: { type: OptionType.BOOLEAN, default: false, description: "Also require Shift" },
    alt: { type: OptionType.BOOLEAN, default: false, description: "Also require Alt" }
});
export function matches(e: KeyboardEvent) {
    return !e.defaultPrevented && !e.repeat && !e.isComposing && (e.ctrlKey || e.metaKey)
        && e.altKey === settings.store.alt && e.shiftKey === settings.store.shift
        && e.key.toLowerCase() === settings.store.key.trim().toLowerCase();
}
function Listener({ save }: { save: () => void; }) {
    useEffect(() => {
        const handle = (event: KeyboardEvent) => {
            if (!matches(event) || typeof save !== "function" || document.querySelector('[role="dialog"]')) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            save();
        };
        document.addEventListener("keydown", handle);
        return () => document.removeEventListener("keydown", handle);
    }, [save]);
    return null;
}

export default definePlugin({
    name: "CtrlEnterSave",
    description: "Save pending settings changes with Ctrl+Enter or a custom shortcut.",
    authors: [{ name: "rootpoi", id: 0n }, { name: "kraethis", id: 0n }],
    tags: ["Utility", "Servers"],
    settings,
    patches: [{
        find: /saveButtonTooltip:\i\}=/,
        replacement: { match: /onSave:(\i),.*?children:\[/, replace: "$&$self.keyListener($1)," }
    }],
    keyListener: (save: () => void) => <Listener key="hc-save" save={save} />
});
