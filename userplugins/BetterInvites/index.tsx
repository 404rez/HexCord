/*
 * Equicord adaptation for HexCord
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Button } from "@components/Button";
import { openUserProfile } from "@utils/discord";
import { InviteStore, useStateFromStores } from "@webpack/common";
import definePlugin from "@utils/types";

import { codes } from "./codes";
function Detail({ code }: { code: string; }) {
    const invite = useStateFromStores([InviteStore], () => InviteStore.getInvite(code));
    if (!invite?.guild) return null;
    const expires = Date.parse(invite.expires_at ?? "");
    const user = invite.inviter;
    return <div style={{ color: "var(--text-muted)", fontSize: 13 }}>
        {invite.guild.name}
        {invite.approximate_member_count != null && " · " + invite.approximate_member_count.toLocaleString() + " members"}
        {Number.isFinite(expires) && " · Expires " + new Date(expires).toLocaleString()}
        {user && <Button variant="link" size="small" onClick={() => openUserProfile(user.id)}>Invited by {user.username}</Button>}
    </div>;
}

export default definePlugin({
    name: "BetterInvites",
    description: "Show cached invite expiry, member counts and an inviter profile action under messages.",
    authors: [{ name: "iamme", id: 0n }, { name: "thororen", id: 0n }],
    tags: ["Utility", "Chat"],
    dependencies: ["MessageAccessoriesAPI"],
    renderMessageAccessory({ message }) {
        return codes(message?.content ?? "").map(code => <Detail key={code} code={code} />);
    }
});
