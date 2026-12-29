/*
 * Bytecord, an unofficial build of Vencord
 * Copyright (c) 2026 Bytecord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { IpcMainInvokeEvent } from "electron";

/** Asks Roblox for the id behind a username, because profile links only work with the id. 0 means nobody has that name. */
export async function getRobloxId(_: IpcMainInvokeEvent, name: string) {
    if (typeof name !== "string" || !/^\w{3,20}$/.test(name)) return 0;

    const response = await fetch("https://users.roblox.com/v1/usernames/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usernames: [name], excludeBannedUsers: false }),
        signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error(`Roblox answered ${response.status}`);

    const id = (await response.json())?.data?.[0]?.id;
    return Number.isSafeInteger(id) && id > 0 ? id as number : 0;
}
