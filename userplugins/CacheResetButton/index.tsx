// HexCord adaptation of TestCord · src/testcordplugins/cacheResetButton/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { isPluginEnabled } from "@api/PluginManager";
import type { PluginNative } from "@utils/types";
import { useState } from "@webpack/common";
function Panel(){
    const [message,set]=useState("");
    const [busy,wait]=useState(false);
    const [confirm,ask]=useState(false);
    async function run(remove=false){
        const api=VencordNative.pluginHelpers?.CacheResetButton as PluginNative<typeof import("./native")>|undefined;
        wait(true);ask(false);
        try{
            if(!api || !isPluginEnabled("CacheResetButton")) throw Error();
            const size=remove ? await api.clear() : await api.size();
            set("HTTP cache · "+(size/1048576).toFixed(1)+" MiB");
        }catch{set("Desktop cache API unavailable.");}finally{wait(false);}
    }
    return <><p role="status">{message}</p>
        <Button disabled={busy} onClick={()=>run()}>Measure cache</Button>
        <Button disabled={busy} onClick={()=>ask(!confirm)}>{confirm?"Cancel":"Clear HTTP cache"}</Button>
        {confirm && <><p>Discord will need to download cached files again.</p>
            <Button onClick={()=>run(true)}>Confirm clear</Button></>}</>;
}

export default definePlugin({
    name: "CacheResetButton",
    description: "Measure the desktop HTTP cache and clear it on demand without removing drafts, cookies or settings.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settingsAboutComponent: () => isPluginEnabled("CacheResetButton") ? <Panel/> : <p>Enable CacheResetButton to use these controls.</p>
});
