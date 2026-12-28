// SPDX-License-Identifier: GPL-3.0-or-later
// Based on TestCord / MessageListeningCover by x2b. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ActivityType } from "@vencord/discord-types/enums";
import { PresenceStore, UserStore, useStateFromStores } from "@webpack/common";

const settings = definePluginSettings({
    spotifyOnly: { type: OptionType.BOOLEAN, description: "Only show Spotify cover art.", default: true },
    showSelf: { type: OptionType.BOOLEAN, description: "Include your own messages.", default: false }
});

export default definePlugin({
    name: "MessageListeningCover",
    description: "Show cover art and track details beside authors with listening activity.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Chat", "Media"],
    dependencies: ["MessageDecorationsAPI"],
    settings,
    renderMessageDecoration({ message }) {
        const { spotifyOnly, showSelf } = settings.use(["spotifyOnly", "showSelf"]);
        const id = message.author.id;
        const activity = useStateFromStores([PresenceStore], () => PresenceStore.getActivities(id)
            .find(a => a.type === ActivityType.LISTENING && a.assets?.large_image), [id]);
        const image = activity?.assets?.large_image;
        if (!activity || !image || !showSelf && id === UserStore.getCurrentUser()?.id) return null;
        const src = /^spotify:[\da-f]{20,64}$/i.test(image) ? "https://i.scdn.co/image/" + image.slice(8)
            : !spotifyOnly && /^mp:external\/[a-zA-Z0-9_./%-]+$/.test(image) && !image.includes("..")
                ? "https://media.discordapp.net/" + image.slice(3) : null;
        const title = [activity.details, activity.state].filter(Boolean).join(" — ") || activity.name;
        return src ? <img key={src} src={src} title={title} alt={title} width={18} height={18} loading="lazy"
            referrerPolicy="no-referrer" style={{ borderRadius: 3 }} onError={e => { e.currentTarget.hidden = true; }} /> : null;
    }
});
