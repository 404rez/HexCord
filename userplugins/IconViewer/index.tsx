// HexCord adaptation of Equicord · src/equicordplugins/iconViewer/index.tsx
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import * as Icons from "@components/Icons";
import { copyWithToast } from "@utils/discord";
import definePlugin from "@utils/types";
import { TextInput, useState } from "@webpack/common";

function Browser() {
    const [query, setQuery] = useState("");
    return <div>
        <TextInput aria-label="Icon search" placeholder="Search icons" value={query} onChange={setQuery}/>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 8, marginTop: 12 }}>
            {Object.entries(Icons).filter(([name]) => name.toLowerCase().includes(query.trim().toLowerCase()))
                .map(([name, Icon]) => <Button key={name} onClick={() => copyWithToast(name)}>
                    <Icon width={20} height={20}/><span style={{ overflowWrap: "anywhere" }}>{name}</span>
                </Button>)}
        </div>
    </div>;
}
export default definePlugin({
    name: "IconViewer",
    description: "Search the bundled Vencord icon library in settings and select a preview to copy its export name.",
    authors: [{ name: "iamme", id: 0n }],
    tags: ["Developers"],
    settingsAboutComponent: Browser
});
