/*
 * Bytecord, an unofficial build of Vencord
 * Copyright (c) 2026 Bytecord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Made-up entries for the Connections list on your own profile. Your real linked accounts are never touched.

import { Button } from "@components/Button";
import { Paragraph } from "@components/Paragraph";
import { classNameFactory } from "@utils/css";
import { findByPropsLazy } from "@webpack";
import { TextInput, Tooltip, useState } from "@webpack/common";

import { CONNECTION_TYPES, findLink, readLink } from "./links";

const cl = classNameFactory("vc-larp-");

export interface LarpConnection {
    type: string;
    name: string;
    /** Where it leads. "" means nowhere, and undefined lets Discord make the link from the name. */
    link?: string;
}

interface Platform { type: string; name: string; icon: { lightPNG: string; }; }
const Platforms: { get(type: string): Platform | undefined; isSupported(type: string): boolean; } = findByPropsLazy("isSupported", "getByUrl");

/** The shape Discord uses, plus our own link */
export const toAccount = ({ type, name, link }: LarpConnection) => ({ type, id: name, name, verified: true, metadata: {}, larpLink: link });

export function ConnectionEditor({ connections, onChange }: { connections: LarpConnection[]; onChange(connections: LarpConnection[]): void; }) {
    const platforms = CONNECTION_TYPES.filter(type => Platforms?.isSupported?.(type)).flatMap(type => Platforms.get(type) ?? []);
    const [type, setType] = useState(() => platforms.find(p => p.type === "roblox")?.type ?? platforms[0]?.type ?? "roblox");
    const [name, setName] = useState("");
    const [address, setAddress] = useState("");
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState("");

    if (!platforms.length) return <Paragraph>Connection types are unavailable in this Discord client.</Paragraph>;
    const trimmed = name.trim();
    const exists = connections.some(other => other.type === type && other.name === trimmed);

    async function add() {
        if (!trimmed || exists || busy) return;
        setProblem("");

        let link: string | undefined;
        if (address.trim()) {
            link = readLink(type, address);
            if (!link) return setProblem("That link doesn't look right. Paste the full address of the profile.");
        } else {
            setBusy(true);
            try {
                link = await findLink(type, trimmed);
                if (link === "") setProblem(`Nobody on Roblox is called ${trimmed}, so it was added without a link.`);
            } catch {
                setProblem("Roblox couldn't be reached, so it was added without a link for now.");
            }
            setBusy(false);
        }
        onChange([...connections, { type, name: trimmed, ...link !== undefined && { link } }]);
        setName("");
        setAddress("");
    }

    return (
        <div className={cl("connections")}>
            {connections.length > 0 && (
                <div className={cl("badges")}>
                    {connections.map(connection => (
                        <button
                            key={`${connection.type}:${connection.name}`}
                            type="button"
                            className={cl("chip")}
                            aria-label={`Remove ${connection.name}`}
                            title="Click to remove"
                            onClick={() => onChange(connections.filter(other => other.type !== connection.type || other.name !== connection.name))}
                        >
                            <img src={Platforms.get(connection.type)?.icon.lightPNG} alt="" width={18} height={18} />
                            <span>{connection.name}</span>
                            <span aria-hidden="true">×</span>
                        </button>
                    ))}
                </div>
            )}
            <div className={cl("badges")}>
                {platforms.map(platform => (
                    <Tooltip key={platform.type} text={platform.name}>
                        {props => (
                            <button {...props} type="button" className={cl("badge")} aria-label={platform.name} aria-pressed={platform.type === type} onClick={() => setType(platform.type)}>
                                <img src={platform.icon.lightPNG} alt="" width={24} height={24} />
                            </button>
                        )}
                    </Tooltip>
                ))}
            </div>
            <form className={cl("add-connection")} onSubmit={e => { e.preventDefault(); add(); }}>
                <TextInput value={name} maxLength={64} placeholder={`Your ${platforms.find(platform => platform.type === type)?.name ?? "account"} name`} onChange={setName} />
                <TextInput value={address} maxLength={300} placeholder={type === "roblox" || type === "steam" ? "Link or ID (optional)" : "Link (optional)"} onChange={setAddress} />
                <Button type="submit" size="small" disabled={!trimmed || exists || busy}>{exists ? "Added" : busy ? "Finding…" : "Add"}</Button>
            </form>
            {problem && <Paragraph size="sm">{problem}</Paragraph>}
        </div>
    );
}
