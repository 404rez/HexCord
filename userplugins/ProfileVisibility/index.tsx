// HexCord adaptation of TestCord · src/testcordplugins/ProfileVisibility/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { getUserSetting } from "@api/UserSettings";
import { isPluginEnabled } from "@api/PluginManager";
import { showToast, useState } from "@webpack/common";
function Controls() {
    const [busy, setBusy] = useState(false);
    const setting = getUserSetting<number>("privacy", "profileVisibility");
    if (!setting) return <p>Profile visibility is unavailable on this client.</p>;
    const value = setting.useSetting();
    if (value !== 1 && value !== 3) return <p>Manage this visibility option in Discord privacy settings.</p>;
    async function change() {
        if (!setting || busy || value !== setting.getSetting()) return;
        setBusy(true);
        try { await setting.updateSetting(value === 1 ? 3 : 1); }
        catch { showToast({ text: "Discord could not update visibility.", variant: "critical" }); }
        finally { setBusy(false); }
    }
    return <div><p>{value === 1 ? "Friends only" : "Friends and servers"}</p>
        <Button disabled={busy} onClick={change}>{value === 1 ? "Allow friends and servers" : "Restrict to friends"}</Button>
    </div>;
}

export default definePlugin({
    name: "ProfileVisibility",
    description: "Review and change profile visibility between friends only and friends plus servers.",
    authors: [{ name: "LOSTSTR", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    dependencies: ["UserSettingsAPI"],
    settingsAboutComponent: () => isPluginEnabled("ProfileVisibility") ? <Controls/> : <p>Enable to review visibility.</p>
});
