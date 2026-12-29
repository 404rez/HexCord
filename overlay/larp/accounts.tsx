/*
 * Bytecord, an unofficial build of Vencord
 * Copyright (c) 2026 Bytecord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Made-up accounts for the Switch Accounts menu. They are only added to what that menu draws.
// Discord's own account list, which is tied to your logins, never hears about them.

import { Button } from "@components/Button";
import { DeleteIcon } from "@components/Icons";
import { classNameFactory } from "@utils/css";
import { chooseFile } from "@utils/web";
import { showToast, TextInput, useRef } from "@webpack/common";

const cl = classNameFactory("vc-larp-");

export interface LarpAccount {
    id: string;
    name: string;
    username: string;
    /** A small picture as a data URL */
    avatar?: string;
    /** Shows Discord's red warning sign, like an account that has to log in again */
    warning?: boolean;
}

const DISCORD_EPOCH = 1420070400000;
const AVATAR_SIZE = 160;
const MAX_GIF = 512 * 1024;

/** Looks like a Discord id, because Discord works out default pictures from it */
function newId(taken: LarpAccount[]) {
    let id: string;
    do id = String((BigInt(Date.now() - DISCORD_EPOCH) << 22n) + BigInt(Math.floor(Math.random() * 4194304)));
    while (taken.some(account => account.id === id));
    return id;
}

export const avatarOf = (account: LarpAccount) =>
    account.avatar || `https://cdn.discordapp.com/embed/avatars/${(BigInt(account.id) >> 22n) % 6n}.png`;

/** What Discord's menu expects. tokenStatus 0 is an expired login, which draws the red warning sign. 2 is a normal one. */
export const toMenuUser = (account: LarpAccount, active = false) => ({
    id: account.id, username: account.username || "user", avatar: null, discriminator: "0", tokenStatus: account.warning && !active ? 0 : 2, pushSyncToken: null
});

const toDataUrl = (blob: Blob) => new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
});

export async function shrinkPicture(file: Blob) {
    if (file.type === "image/gif" && file.size <= MAX_GIF) return toDataUrl(file); // keeps moving

    const image = await createImageBitmap(file);
    const side = Math.min(image.width, image.height);
    const size = Math.min(side, AVATAR_SIZE);
    const canvas = new OffscreenCanvas(size, size);
    const context = canvas.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, size, size);
    image.close();
    return toDataUrl(await canvas.convertToBlob({ type: "image/webp", quality: 0.9 }));
}

export function AccountEditor({ accounts, onChange }: { accounts: LarpAccount[]; onChange(accounts: LarpAccount[]): void; }) {
    const latest = useRef(accounts);
    latest.current = accounts;
    const change = (id: string, changes: Partial<LarpAccount>) =>
        onChange(latest.current.map(account => account.id === id ? { ...account, ...changes } : account));

    async function pickAvatar(id: string) {
        const file = await chooseFile("image/png,image/jpeg,image/webp,image/gif");
        if (!file) return;
        try {
            change(id, { avatar: await shrinkPicture(file) });
        } catch {
            showToast({ text: "That picture couldn't be opened. Try another one.", variant: "critical" });
        }
    }

    return (
        <div className={cl("accounts")}>
            {accounts.map(account => (
                <div key={account.id} className={cl("account")}>
                    <button type="button" className={cl("avatar")} aria-label="Change picture" title="Change picture" onClick={() => pickAvatar(account.id)}>
                        <img src={avatarOf(account)} alt="" width={40} height={40} />
                    </button>
                    <TextInput value={account.username} maxLength={32} placeholder="Username" aria-label="Username" onChange={username => change(account.id, { username })} />
                    <TextInput value={account.name} maxLength={32} placeholder="Display name" aria-label="Display name" onChange={name => change(account.id, { name })} />
                    <button
                        type="button"
                        className={cl("warning")}
                        aria-label="Warning sign"
                        aria-pressed={!!account.warning}
                        title={account.warning ? "Hide the warning sign" : "Show a warning sign"}
                        onClick={() => change(account.id, { warning: !account.warning })}
                    >
                        <svg viewBox="0 0 24 24" width={20} height={20} aria-hidden="true">
                            <circle cx="12" cy="12" r="11" fill="currentColor" />
                            <path d="M12 6v7M12 17v.1" stroke="var(--white-500, #fff)" strokeWidth={2.6} strokeLinecap="round" />
                        </svg>
                    </button>
                    <button type="button" className={cl("remove")} aria-label={`Remove ${account.username || "account"}`} title="Remove" onClick={() => onChange(accounts.filter(other => other.id !== account.id))}>
                        <DeleteIcon width={18} height={18} />
                    </button>
                </div>
            ))}
            <Button size="small" variant="secondary" onClick={() => onChange([...accounts, { id: newId(accounts), name: "", username: "" }])}>
                Add account
            </Button>
        </div>
    );
}
