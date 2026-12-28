/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of Equicord's ClipUpload and TestCord's WaveForge send flow.
import { ChannelStore, Constants, PermissionsBits, PermissionStore, RestAPI, SelectedChannelStore, SnowflakeUtils, UserStore } from "@webpack/common";

export function allowed(id: string, voice: boolean) {
    const channel = ChannelStore.getChannel(id);
    return id === SelectedChannelStore.getChannelId() && !!channel && (!channel.guild_id || (
        PermissionStore.can(PermissionsBits.VIEW_CHANNEL, channel) &&
        PermissionStore.can(PermissionsBits.SEND_MESSAGES, channel) &&
        PermissionStore.can(PermissionsBits.ATTACH_FILES, channel) &&
        (!voice || PermissionStore.can(PermissionsBits.SEND_VOICE_MESSAGES, channel))
    ));
}
type Clip = { title: string; spoiler: boolean; };
type Voice = { waveform: string; duration: number; };
export async function publish(id: string, owner: string, file: File, options: Clip | Voice, signal: AbortSignal) {
    const voice = "waveform" in options;
    function verify() {
        if (signal.aborted || owner !== UserStore.getCurrentUser()?.id || !allowed(id, voice)) throw Error("Chat changed or permission lost");
    }
    verify();
    const meta = voice ? {} : {
        is_clip: true, is_spoiler: options.spoiler, title: options.title,
        clip_created_at: new Date(file.lastModified || Date.now()).toISOString(), clip_participant_ids: []
    };
    const attachments = Constants.Endpoints as any;
    const reserve = await RestAPI.post({
        url: attachments.MESSAGE_CREATE_ATTACHMENT_UPLOAD?.(id) ?? "/channels/" + id + "/attachments",
        body: { files: [{ id: "0", filename: file.name, file_size: file.size, original_content_type: file.type, ...meta }] }
    });
    const target = reserve.body?.attachments?.[0];
    if (!target?.upload_filename || !target.upload_url) throw Error("Missing upload slot");
    const address = new URL(target.upload_url);
    if (address.protocol !== "https:" || address.port || address.username || address.password ||
        !["discord-attachments-uploads-prd.storage.googleapis.com", "attachments.discord.com", "cdn.discordapp.com"].includes(address.hostname))
        throw Error("Unrecognized attachment upload host");
    verify();
    const result = await fetch(address.href, { method: "PUT", body: file, credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", signal });
    if (!result.ok) throw Error("Could not upload attachment");
    verify();
    const response = await RestAPI.post({
        url: Constants.Endpoints.MESSAGES(id),
        body: {
            flags: voice ? 1 << 13 : 0,
            nonce: SnowflakeUtils.fromTimestamp(Date.now()), content: "", channel_id: id,
            allowed_mentions: { parse: [] }, type: 0,
            attachments: [{
                id: "0", filename: file.name, uploaded_filename: target.upload_filename,
                ...meta, ...(voice ? { duration_secs: options.duration, waveform: options.waveform } : {})
            }]
        }
    });
    if (response.ok === false) throw Error("Message rejected");
}
