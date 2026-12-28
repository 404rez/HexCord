/*
 * TestCord adaptation for HexCord
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Button } from "@components/Button";
import { FluxDispatcher, GuildMemberStore, showToast, UserProfileStore, UserStore } from "@webpack/common";
import definePlugin from "@utils/types";

interface Draft { owner: string; nickname: string; pronouns?: string; bio?: string; }
let saved: Draft | undefined;
export function copy(guild: string) {
    const owner = UserStore.getCurrentUser()?.id;
    if (!owner || !GuildMemberStore.getMember(guild, owner)) return;
    const profile = UserProfileStore.getGuildMemberProfile(owner, guild);
    saved = {
        owner, nickname: GuildMemberStore.getNick(guild, owner) || "",
        pronouns: profile?.pronouns ?? undefined, bio: profile?.bio ?? undefined
    };
    showToast({ text: "Server profile copied for this session." });
}
export function paste(clear = false) {
    const user = UserStore.getCurrentUser();
    if (!user || !clear && saved?.owner !== user.id) return showToast({ text: "Copy your server profile first." });
    FluxDispatcher.dispatch({ type: "GUILD_IDENTITY_SETTINGS_SET_PENDING_NICKNAME", nickname: clear ? "" : saved!.nickname });
    if (clear || saved?.pronouns != null)
        FluxDispatcher.dispatch({ type: "GUILD_IDENTITY_SETTINGS_SET_PENDING_PRONOUNS", pronouns: clear ? "" : saved!.pronouns });
    if (user.premiumType === 2 && (clear || saved?.bio != null))
        FluxDispatcher.dispatch({ type: "GUILD_IDENTITY_SETTINGS_SET_PENDING_BIO", bio: clear ? "" : saved!.bio });
}

export default definePlugin({
    name: "ServerProfilesToolbox",
    description: "Copy, paste or clear pending nickname, pronouns and supported bio fields in the server profile editor.",
    authors: [{ name: "x2b", id: 0n }, { name: "nnenaza", id: 0n }],
    tags: ["Utility", "Servers"],
    patchServerProfiles(guild: { id: string; }) {
        return <div key="hc-server-profile-tools" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <Button variant="secondary" onClick={() => copy(guild.id)}>Copy profile text</Button>
            <Button variant="secondary" onClick={() => paste()}>Paste as draft</Button>
            <Button variant="secondary" onClick={() => paste(true)}>Clear draft fields</Button>
        </div>;
    },
    patches: [{
        find: "PROFILE_CUSTOMIZATION_GUILD_HINT.format",
        replacement: {
            match: /\(0,\i\.jsx\)\(\i\.\i,\{guildId:(\i)\.id,/,
            replace: "$self.patchServerProfiles($1),$&"
        }
    }],
    flux: { LOGOUT() { saved = undefined; } },
    stop() { saved = undefined; }
});
