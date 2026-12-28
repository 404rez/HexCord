/*
 * Endcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    maximum: {
        type: OptionType.NUMBER,
        description: "Maximum preview dimension in pixels (120–720).",
        default: 300
    }
});

// Adapted for HexCord from Endcord / src/plugins/betterGifLoad/index.ts
export default definePlugin({
    name: "BetterGifLoad",
    description: "Choose a maximum preview size for GIF picker images on Discord’s media proxy.",
    tags: ["Media", "Utility"],
    authors: [{ name: "rootpoi, kraethis and ewlle", id: 0n }],
    settings,
    patches: [
        {
            find: '"GIFPickerViewStore"',
            replacement: [
                {
                    match: /(GIF_PICKER_QUERY_SUCCESS.{0,200}width:(\i),height:(\i),)src:(\i\(\i\)),gifSrc:(\i\(\i\))/,
                    replace: "$1src:$self.parseLink($4,[$2,$3],true),gifSrc:$self.parseLink($5,[$2,$3],true)",
                },
                {
                    match: /(GIF_PICKER_TRENDING_FETCH_SUCCESS.{0,400})src:(\i\(\i\.trendingGIFPreview\.src\))/,
                    replace: "$1src:$self.parseLink($2,undefined,true)",
                },
                {
                    match: /src:(\i\(\i\.src\))(,type:\i\.\i\.TRENDING_CATEGORY,)/,
                    replace: "src:$self.parseLink($1,undefined,true)$2",
                },
            ]
        },
        {
            find: "renderEmptyFavorite",
            replacement: [
                {
                    // Discord now builds the image URL through a helper (`F`) and
                    // pools the <img> element; the old inline "animated" anchor is
                    // gone. Inject the quality conversion at the two img-src
                    // assignment points this module still has.
                    match: /\._image\.src=(\i\(\i\.src\))/,
                    replace: "._image.src=$self.parseLink($1)",
                },
                {
                    match: /src:(\i\(\i\)),width:(\i),height:(\i),/,
                    replace: "src:$self.parseLink($1,[$2,$3]),width:$2,height:$3,",
                },
                {
                    match: /(this\.handleCanPlay,\i)\.src=(\i)/,
                    replace: "$1.src=$self.parseLink($2,[this.props.coords.width,this.props.coords.height])",
                },
            ],
        },
    ],
    parseLink(link: string, sizes?: [number, number], forceImage = false) {
        let url: URL;
        try {
            url = new URL(link.startsWith("//") ? "https:" + link : link);
        } catch { return link; }
        if (url.protocol !== "https:" || !/^(?:media|images-ext-\d+)\.discordapp\.net$/i.test(url.host)) return link;
        if (/\.(mp4|webm)$/i.test(url.pathname)) return link;
        const max = Math.min(720, Math.max(120, Math.floor(settings.store.maximum || 300)));
        const width = Number(url.searchParams.get("width")) || sizes?.[0];
        const height = Number(url.searchParams.get("height")) || sizes?.[1];
        if (width && height && width > 0 && height > 0 && Number.isFinite(width + height)) {
            const ratio = Math.min(1, max / Math.max(width, height));
            url.searchParams.set("width", String(Math.max(1, Math.round(width * ratio))));
            url.searchParams.set("height", String(Math.max(1, Math.round(height * ratio))));
        } else if (forceImage) {
            url.searchParams.set("width", String(max));
        }
        url.searchParams.set("format", "webp");
        url.searchParams.set("animated", "true");
        return url.href;
    }
});
