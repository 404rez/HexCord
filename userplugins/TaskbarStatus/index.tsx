/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord src/testcordplugins/TaskbarStatus/index.tsx
import definePlugin, { PluginNative } from "@utils/types";
import { getUserSetting } from "@api/UserSettings";
import { UserStore, showToast } from "@webpack/common";
const api = () => VencordNative.pluginHelpers?.TaskbarStatus as PluginNative<typeof import("./native")> | undefined;
let generation = 0;
let startup: ReturnType<typeof setTimeout>;
async function watch(token: number) {
    try {
        const client = api();
        if (!client) throw Error();
        const owner = UserStore.getCurrentUser()?.id;
        while (generation === token && owner) {
            const status = await client.next();
            if (generation !== token || !status || UserStore.getCurrentUser()?.id !== owner) break;
            const setting = getUserSetting("status", "status");
            if (!setting) throw Error();
            await setting.updateSetting(status);
        }
    } catch {
        if (token === generation) {
            stop();
            showToast({ text: "Windows taskbar status unavailable" });
        }
    }
}
function stop() {
    generation++;
    clearTimeout(startup);
    void api()?.clear().catch(() => showToast({ text: "Restart to clear taskbar controls" }));
}

export default definePlugin({
    name: "TaskbarStatus",
    description: "Set Discord status with four buttons in the Windows taskbar thumbnail preview.",
    authors: [{ name: "yusufaf", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    dependencies: ["UserSettingsAPI"],
    start() { const token = ++generation; startup = setTimeout(() => void watch(token), 150); },
    stop, flux: { LOGOUT: stop }
});
