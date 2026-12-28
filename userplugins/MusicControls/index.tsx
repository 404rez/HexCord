// HexCord adaptation of Equicord · src/equicordplugins/musicControls/index.tsx
/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2022 Vendicated and contributors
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
import { isPluginEnabled } from "@api/PluginManager";
import { Controls, command, release } from "./sessions";

export default definePlugin({
    name: "MusicControls",
    description: "Control the current Windows media session from the toolbox or settings, including Spotify and Tidal when supported.",
    tags: ["Activity", "Media"],
    authors: [{ name: "Ven, afn, KraXen72, Av32000, nin0dev, thororen, vmohammad and Joona", id: 0n }, { name: "HexCord", id: 0n }],
    toolboxActions:{
        "Previous media track":()=>command("MusicControls","previous"),
        "Toggle media playback":()=>command("MusicControls","toggle"),
        "Next media track":()=>command("MusicControls","next")
    },
    settingsAboutComponent:()=>isPluginEnabled("MusicControls")?<Controls app="MusicControls"/>:<p>Enable MusicControls on Windows to control the active media session.</p>,
    stop(){release("MusicControls");}
});
