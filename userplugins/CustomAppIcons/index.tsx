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
// HexCord adaptation of Kernixcord CustomAppIcons.
import definePlugin, { OptionType } from "@utils/types";
import { showToast } from "@webpack/common";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
const settings = definePluginSettings({
    image: { type: OptionType.CUSTOM, default: "" },
    size: { type: OptionType.SLIDER, markers: [20, 24, 28, 32, 36], default: 28, description: "Icon width" }
});
function choose(file: File) {
    if (file.type !== "image/png" || file.size > 65536) return showToast({ text: "Choose a PNG up to 64 KiB." });
    const reader = new FileReader();
    reader.onload = () => {
        if (typeof reader.result !== "string" || !reader.result.startsWith("data:image/png;base64,iVBORw0KGgo"))
            return showToast({ text: "Invalid PNG signature." });
        settings.store.image = reader.result;
    };
    reader.onerror = () => showToast({ text: "Unable to read the icon." });
    reader.readAsDataURL(file);
}
function Icon({ original }: { original: React.ReactNode; }) {
    const { image, size } = settings.use(["image", "size"]);
    return image.startsWith("data:image/png;base64,iVBORw0KGgo")
        ? <img draggable={false} src={image} alt="" width={size} height={size} style={{ objectFit: "contain" }}/>
        : original;
}

export default definePlugin({
    name: "CustomAppIcons",
    description: "Set a local PNG as the in-app Home icon. Clear it to return to the original logo.",
    authors: [{ name: "feelslove", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    settingsAboutComponent: () => <div>
        <label>Home icon <input type="file" accept="image/png" onChange={e => {
            const file = e.currentTarget.files?.[0];
            if (file) choose(file);
        }}/></label>
        <Button onClick={() => { settings.store.image = ""; }}>Reset Home icon</Button>
    </div>,
    renderHome(original: React.ReactNode) { return <Icon original={original}/>; },
    patches: [{
        find: "#{intl::DISCODO_DISABLED}",
        replacement: {
            match: /\(0,\i\.jsx\)\(\i\.\i,\{size:"custom",color:"currentColor",width:\d+,height:\d+\}\)/,
            replace: "$self.renderHome($&)"
        }
    }]
});
