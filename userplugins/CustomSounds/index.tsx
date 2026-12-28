/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of OpenCord CustomSounds.
import definePlugin, { OptionType } from "@utils/types";
import { showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
const cues = ["mute", "unmute", "deafen", "undeafen", "user_join", "user_leave"];
const settings = definePluginSettings({
    clips: { type: OptionType.CUSTOM, default: {} as Record<string, string> }
});
function edit(id: string, file?: File) {
    if (!file) {
        const clips = { ...settings.store.clips };
        delete clips[id];
        settings.store.clips = clips;
        return;
    }
    if (!/^audio\/(mpeg|wav|ogg)$/.test(file.type) || file.size > 128 * 1024)
        return showToast({ text: "Choose an MP3, WAV or Ogg file up to 128 KiB." });
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === "string")
        settings.store.clips = { ...settings.store.clips, [id]: reader.result }; };
    reader.onerror = () => showToast({ text: "Could not read the selected audio." });
    reader.readAsDataURL(file);
}
function Clips() {
    const { clips } = settings.use(["clips"]);
    return <div style={{ display: "grid", gap: 12 }}>
        {cues.map(id => <div key={id}>
            <label>{id.replace("_", " ")} <input type="file" accept="audio/mpeg,audio/wav,audio/ogg" onChange={e => {
                const f = e.currentTarget.files?.[0];
                if (f) edit(id, f);
                e.currentTarget.value = "";
            }}/></label>
            {clips[id] && <Button onClick={() => edit(id)}>Reset</Button>}
        </div>)}
    </div>;
}

export default definePlugin({
    name: "CustomSounds",
    description: "Replace six classic voice cues with local MP3, WAV or Ogg files. Reset each sound separately.",
    authors: [{ name: "x2b", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Voice"],
    settings,
    settingsAboutComponent: Clips,
    findOverride(id: string) {
        const data = settings.store.clips[id];
        return cues.includes(id) && typeof data === "string" && /^data:audio\/(mpeg|wav|ogg);base64,/.test(data) ? data : null;
    },
    patches: [{
        find: 'Error("could not play audio")',
        replacement: {
            match: /(?<=new Audio;\i\.src=)\i\([0-9]+\)\("\.\/"\.concat\(this\.name,"\.mp3"\)\)/,
            replace: "($self.findOverride(this.name)??$&)"
        }
    }]
});
