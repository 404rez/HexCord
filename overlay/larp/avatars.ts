/*
 * Bytecord, an unofficial build of Vencord
 * Copyright (c) 2026 Bytecord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Shows the picture of the made-up account you switched to. EditUsers already decides which picture Discord draws,
// so this answers first when there is one.

import { settings as editUsers } from "@plugins/editUsers/data";

const avatars = new Map<string, string>();

/** Sets or clears the picture and gives back the one before it. quiet skips redrawing. */
export function setLarpAvatar(userId: string, url?: string, quiet = false) {
    const previous = avatars.get(userId);
    if (previous === url) return previous;
    if (url) avatars.set(userId, url);
    else avatars.delete(userId);
    // EditUsers redraws pictures when its own list changes
    if (!quiet) editUsers.store.users = { ...editUsers.plain.users };
    return previous;
}

let undo: (() => void) | undefined;

export function unhookAvatars() {
    undo?.();
    undo = undefined;
    avatars.clear();
}

export function hookAvatars() {
    if (undo) return;

    const plugin = Vencord.Plugins.plugins.EditUsers as any;
    if (!plugin?.getAvatarUrl || !plugin.useAvatar) return;
    const { getAvatarUrl, useAvatar } = plugin;
    undo = () => Object.assign(plugin, { getAvatarUrl, useAvatar });
    plugin.getAvatarUrl = (user?: { id: string; }, fallback?: string) => avatars.get(user?.id ?? "") ?? getAvatarUrl.call(plugin, user, fallback);
    plugin.useAvatar = (user: { id: string; } | undefined, member: unknown, preview: unknown, fallback?: string) => {
        const url = useAvatar.call(plugin, user, member, preview, fallback);
        return preview === undefined && avatars.get(user?.id ?? "") || url;
    };
}
