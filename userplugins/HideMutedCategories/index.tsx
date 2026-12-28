/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/**
 * @name HideMutedCategories
 * @author DevilBro
 * @authorId 278543574059057154
 * @version 1.1.4
 * @description Hides muted Categories, if muted Channels are hidden
 * @invite Jx3TjNS
 * @donate https://www.paypal.me/MircoWittrien
 * @patreon https://www.patreon.com/MircoWittrien
 * @website https://mwittrien.github.io/
 * @source https://github.com/mwittrien/BetterDiscordAddons/tree/master/Plugins/HideMutedCategories/
 * @updateUrl https://mwittrien.github.io/BetterDiscordAddons/Plugins/HideMutedCategories/HideMutedCategories.plugin.js
 */

import definePlugin from "@utils/types";
import { ChannelStore, ReadStateStore, SelectedChannelStore } from "@webpack/common";

import { filterMutedCategoryRows } from "./model";

type ChannelLike = {
    id: string;
    parent_id?: string | null;
};

type CategoryLike = {
    id?: string;
    isMuted?: boolean;
    guild?: { hideMutedChannels?: boolean; };
    channels?: Record<string, { id?: string; record?: ChannelLike; }>;
};

function getMentionCount(channelId: string) {
    try {
        return ReadStateStore.getMentionCount(channelId);
    } catch {
        return 0;
    }
}

function getChannel(channelId: string | null | undefined) {
    if (!channelId) return undefined;
    try {
        return ChannelStore.getChannel(channelId) as ChannelLike | null | undefined;
    } catch {
        return undefined;
    }
}

export default definePlugin({
    name: "HideMutedCategories",
    description: "Hide muted categories when Hide Muted Channels is active, keeping selections and mentions visible.",
    authors: [{ name: "DevilBro", id: 278543574059057154n }],
    tags: ["Appearance", "Servers"],

    patches: [
        {
            // ChannelListStore's channel model is the native render-level source of truth.
            find: '"placeholder-channel-id"',
            replacement: [
                {
                    // Apply the rule when a channel model is constructed.
                    match: /constructor\((\i),(\i),(\i)\)\{this\.category=\1,this\.record=\2,this\.id=\2\.id;let\{renderLevel:(\i),threadIds:(\i)\}=this\.computeState\(\3\);/,
                    replace: "$&$4=$self.filterRenderLevel($4,this.category,this.record,$3);"
                },
                {
                    // Re-apply it after Discord recomputes a channel model.
                    match: /(updateChannel\((\i),(\i)\)\{let \i=!1;null!=\2&&\2!==this\.record&&\(this\.record=\2,\i=!0\);let (\i)=this\.computeState\(\3\);)/,
                    replace: "$1$4.renderLevel=$self.filterRenderLevel($4.renderLevel,this.category,this.record,$3);"
                },
                {
                    // Keep a placeholder row so the muted category header does not shift layout.
                    match: /getRows\(\)\{let (\i)=this\.getShownChannelIds\(\);return 0===\1\.length&&this\.shouldShowEmptyCategory\(\)\?\[(\i)\]:\1\}/,
                    replace: "getRows(){let $1=this.getShownChannelIds();return 0===$1.length&&(this.isMuted&&this.guild.hideMutedChannels||this.shouldShowEmptyCategory())?[$2]:$1}"
                }
            ]
        },
        {
            // The channel-list renderer owns category headers.
            find: "renderBottomUnread(){",
            replacement: [
                {
                    match: /(renderSection=(\i)=>\{let\{section:(\i)\}=\i,\{guildChannels:(\i),guildChannelsVersion:\i,guild:(\i),selectedChannelId:(\i),disableManageChannels:\i\}=this\.props;)(return)/,
                    replace: "$1if($self.shouldHideCategoryHeader($4,$3,$6))return null;$7"
                },
                {
                    // A null section still reserves its height in the virtual list; collapse it.
                    match: /(getSectionHeight=(\i)=>\{)/,
                    replace: "$1if($self.shouldHideCategoryHeader(this.props.guildChannels,$2,this.props.selectedChannelId))return 0;"
                }
            ]
        }
    ],

    /** Hide a channel row that Discord would otherwise show inside a muted category. */
    filterRenderLevel(renderLevel: number, category: CategoryLike, record: ChannelLike, state: {
        selectedChannel?: ChannelLike | null;
        selectedVoiceChannelId?: string | null;
    }) {
        return filterMutedCategoryRows([{
            id: record.id,
            renderLevel,
            mentionCount: getMentionCount(record.id),
        }], {
            hideMutedChannels: category?.guild?.hideMutedChannels === true,
            categoryMuted: category?.isMuted === true,
            selectedChannelId: state?.selectedChannel?.id,
            selectedVoiceChannelId: state?.selectedVoiceChannelId,
        }).rows[0].renderLevel;
    },

    /** Upstream's header rule: muted category stays when a selected child or a mention lives in it. */
    shouldHideCategoryHeader(guildChannels: {
        getNamedCategoryFromSection?: (section: number) => CategoryLike | undefined;
        voiceChannelsSectionNumber?: number;
    } | undefined, section: number, selectedId?: string | null) {
        // Only named categories are addressable; skip the 5 fixed sections and voice channels
        // without triggering the model's assertion throw.
        if (!Number.isInteger(section) || section < 5) return false;
        if (typeof guildChannels?.voiceChannelsSectionNumber === "number" && section >= guildChannels.voiceChannelsSectionNumber) return false;
        let category: CategoryLike | undefined;
        try {
            category = guildChannels?.getNamedCategoryFromSection?.(section);
        } catch {
            return false;
        }
        if (!category?.id || !category.isMuted || category?.guild?.hideMutedChannels !== true) return false;

        if (getChannel(selectedId)?.parent_id === category.id) return false;
        if (getChannel(SelectedChannelStore.getVoiceChannelId())?.parent_id === category.id) return false;

        return !Object.values(category.channels ?? {}).some(channel => {
            const record = channel.record ?? channel as ChannelLike;
            return Boolean(record?.id) && getMentionCount(record.id) > 0;
        });
    },

});
