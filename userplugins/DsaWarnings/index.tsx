// HexCord adaptation of TestCord · src/testcordplugins/DsaWarnings/index.tsx
/*
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
// Account standing controls adapted from Kittycord kittyTweaks.
import { SafetyHubStore, SettingsRouter, StreamerModeStore, UserStore, showToast, useStateFromStores } from "@webpack/common";
const settings = definePluginSettings({
    notify: { type: OptionType.BOOLEAN, default: true, description: "Notify privately about changes to your account standing" }
});
const labels = new Map([[100,"All good"],[200,"Limited"],[300,"Very limited"],[400,"At risk"],[500,"Suspended"]]);
export function snapshot() {
    if (!SafetyHubStore?.isInitialized() || SafetyHubStore.getFetchError()) return null;
    const ids = SafetyHubStore.getClassifications().map(item=>item.id).filter(id=>/^\d{1,24}$/.test(id));
    const state = SafetyHubStore.getAccountStanding()?.state;
    return { state, ids, dsa: SafetyHubStore.getIsDsaEligible(), appeal: SafetyHubStore.getIsAppealEligible() };
}
function open() { SettingsRouter.openUserSettings("account_standing_panel"); }
function Panel() {
    const data = useStateFromStores([SafetyHubStore, StreamerModeStore], () => StreamerModeStore.enabled ? null : snapshot());
    return <>
        <Button onClick={open}>Open Discord Account Standing</Button>
        {data ? <>
            <p>{labels.get(data.state) ?? "Unknown standing"} · {data.ids.length} cached classifications</p>
            <p>DSA eligible: {data.dsa ? "Yes" : "No"} · Appeal eligible: {data.appeal ? "Yes" : "No"}</p>
            <details><summary>Classification IDs</summary><pre style={{userSelect:"text"}}>{data.ids.join("\n")}</pre></details>
        </> : <p>Open Account Standing to load details. Details are hidden in streamer mode.</p>}
    </>;
}
let previous: ReturnType<typeof snapshot> = null;
let owner = "";
function clear() { previous=null; owner=""; }
function changed() {
    const id = UserStore.getCurrentUser()?.id;
    const data = snapshot();
    if (!id || !data) return clear();
    const before = previous;
    const notify = owner===id && before && (before.state!==data.state || data.ids.some(key=>!before.ids.includes(key)));
    owner=id;
    previous=data;
    if (notify && settings.store.notify && !StreamerModeStore.enabled)
        showToast({ text:"Account standing updated. Review it in Discord settings." });
}

export default definePlugin({
    name: "DsaWarnings",
    description: "Inspect your own cached account standing, DSA review eligibility and warning IDs. Alert when new classifications arrive.",
    authors: [{ name: "omaw and Kittycord contributors", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Notifications"],
    settings,
    settingsAboutComponent: Panel,
    toolboxActions: { "Account standing": open },
    start() { changed(); SafetyHubStore.addChangeListener(changed); },
    stop() { SafetyHubStore.removeChangeListener(changed); clear(); },
    flux:{LOGOUT:clear}
});
