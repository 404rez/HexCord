/*
 * Bytecord, an unofficial build of Vencord
 * Copyright (c) 2026 Bytecord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Puts your Larp in your About Me. That only starts when you click Share, and after that it keeps up with your changes.

import { Button } from "@components/Button";
import { Divider } from "@components/Divider";
import { FormSwitch } from "@components/FormSwitch";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { classNameFactory } from "@utils/css";
import { Logger } from "@utils/Logger";
import { AuthenticationStore, Constants, FluxDispatcher, RestAPI, useState } from "@webpack/common";

import { findCode, withCode, withoutCode } from "./share";

const cl = classNameFactory("vc-larp-");
const logger = new Logger("Larp");

/** Always asks Discord, because writing back an old copy would undo what you changed somewhere else. */
async function getBio(): Promise<string> {
    const id = AuthenticationStore.getId();
    const { body } = await RestAPI.get({
        url: Constants.Endpoints.USER_PROFILE(id),
        query: { with_mutual_guilds: false, with_mutual_friends_count: false },
        oldFormErrors: true
    });
    const bio = body?.user_profile?.bio ?? body?.user?.bio;
    if (body?.user?.id !== id || typeof bio !== "string") throw new Error("Discord didn't send the About Me");
    FluxDispatcher.dispatch({ type: "USER_PROFILE_FETCH_SUCCESS", userProfile: body });
    return bio;
}

export const GONE = "gone";

// One at a time, so a later change never gets overwritten by an earlier one
let queue: Promise<unknown> = Promise.resolve();

/**
 * Puts the code in your About Me, or takes it out. Gives back what went wrong, if anything.
 * @param onlyReplace Leaves an About Me without a code alone and gives back GONE, because you took it out yourself
 */
export function saveCode(code?: string, onlyReplace = false) {
    const id = AuthenticationStore.getId();
    const saved = queue.then(() => writeCode(code, onlyReplace, id));
    queue = saved;
    return saved;
}

async function writeCode(code: string | undefined, onlyReplace: boolean, id: string): Promise<string | undefined> {
    try {
        if (!id || id !== AuthenticationStore.getId()) return "Account changed. Try again.";
        const bio = await getBio();
        if (id !== AuthenticationStore.getId()) return "Account changed. Try again.";
        const now = findCode(bio);
        if (onlyReplace && !now) return GONE;
        if (now === code) return;

        const next = code ? withCode(bio, code) : withoutCode(bio);
        if (typeof next === "number") {
            return `Your About Me and your Larp don't both fit. Make your About Me ${next} characters shorter, or pick fewer badges or connections.`;
        }
        await RestAPI.patch({ url: Constants.Endpoints.USER_PROFILE("@me"), body: { bio: next }, oldFormErrors: true });
    } catch (e) {
        logger.error("Could not change the About Me", e);
        return "Discord didn't save it. Nothing changed. Try again in a few minutes.";
    }
    // Only so Discord shows the new one right away
    getBio().catch(() => { });
}

interface ShareBoxProps {
    existing: boolean;
    code: string;
    shared?: string;
    onShared(code?: string): void;
    showLarp: boolean;
    onShowLarp(on: boolean): void;
}

export function ShareBox({ code, existing, shared, onShared, showLarp, onShowLarp }: ShareBoxProps) {
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState("");
    const current = shared === code;

    async function save(next?: string) {
        if (busy) return;
        setBusy(true);
        const problem = await saveCode(next);
        setBusy(false);
        setProblem(problem ?? "");
        if (!problem) onShared(next);
    }

    return (
        <section className={cl("share")}>
            <Heading>Share your Larp</Heading>
            <Paragraph>
                {!shared
                    ? "People with compatible HexCord or Bytecord clients can see your badges, username, member date and connections when they open your profile, if they chose to see Larp. Sharing writes an encoded tag to your real Discord About Me and syncs future changes. Anyone with access to your bio can decode it."
                    : current
                        ? "On. People who chose to see Larp see yours when they open your profile."
                        : "You changed your Larp. Other people get the new one in a moment, or click Update to send it now."}
            </Paragraph>
            <div className={cl("share-buttons")}>
                {!current && <Button size="small" disabled={busy} onClick={() => save(code)}>{busy ? "Saving…" : shared ? "Update" : "Share my Larp"}</Button>}
                {(shared || existing) && <Button size="small" variant="secondary" disabled={busy} onClick={() => save()}>Stop sharing</Button>}
            </div>
            {problem && <Paragraph size="sm" role="alert">{problem}</Paragraph>}
            <Divider />
            <FormSwitch
                title="See other people's Larp"
                description="Shows what other compatible clients share. It's made up but looks real. Right-click someone to see their real username."
                value={showLarp}
                onChange={onShowLarp}
                hideBorder
            />
        </section>
    );
}
