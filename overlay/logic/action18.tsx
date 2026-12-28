// SPDX-License-Identifier: GPL-3.0-or-later
// Upstream licenses and scope are in action18.md. Host checks SHA-256 before activation.
import { addContextMenuPatch, removeContextMenuPatch, type NavContextMenuPatchCallback } from "@api/ContextMenu";
import { copyWithToast } from "@utils/discord";
import { saveFile } from "@utils/web";
import { ChannelStore, GuildMemberStore, Menu, React, showToast } from "@webpack/common";

function copy(value: string) {
    if (value) void copyWithToast(value).catch(() => showToast({ text: "Clipboard write failed." }));
}

function markdown(node: Node): string {
    if (node.nodeType === 3) return node.textContent ?? "";
    const el = node as HTMLElement;
    if (el.tagName === "BR") return "\n";
    if (el.tagName === "IMG") return el.getAttribute("alt") ?? "";
    const text = Array.from(el.childNodes, markdown).join("");
    if (el.tagName === "A" && /^https?:\/\//i.test(el.getAttribute("href") ?? ""))
        return "[" + text + "](" + el.getAttribute("href") + ")";
    const mark = ({ STRONG: "**", EM: "*", S: "~~", U: "__", CODE: "`" } as Record<string,string>)[el.tagName] ?? "";
    return mark + text + mark;
}

function unified(source: string) {
    const selectors = JSON.parse(required(source.match(/const selectors = (\[.*\]);/)?.[1]));
    if (!Array.isArray(selectors) || selectors.length !== 3) throw Error("Missing copy selectors");
    function click(event: MouseEvent) {
        const target = event.target;
        if (!(target instanceof Element) || target.closest("a,button,input,textarea,[contenteditable=true],[role=button]") ||
            event.button || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey || window.getSelection()?.toString()) return;
        const item = target.closest(selectors.join(","));
        if (item) copy(Array.from(item.childNodes, markdown).join("").trim());
    }
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
}

function required(text?: string) {
    if (!text) throw Error("Unsupported community action source");
    return text;
}

async function download(path: string, filename: string, signal: AbortSignal) {
    try {
        const response = await fetch("https://cdn.discordapp.com/" + path, {
            credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
            signal: AbortSignal.any([signal, AbortSignal.timeout(15000)])
        });
        if (!response.ok || !/^image\/(gif|png)$/i.test(response.headers.get("content-type") ?? "")) throw Error("Invalid avatar");
        const image = await response.blob();
        if (!signal.aborted) saveFile(new File([image], filename, { type: image.type }));
    } catch {
        if (!signal.aborted) showToast({ text: "Could not download this avatar." });
    }
}

function embedText(e: any) {
    return [e.author?.name, e.rawTitle ?? e.title, e.url, e.rawDescription ?? e.description,
        ...(e.fields ?? []).flatMap((f: any) => [f.rawName ?? f.name, f.rawValue ?? f.value]),
        e.thumbnail?.url, e.image?.url, e.video?.url, e.footer?.text ?? e.footer?.rawText
    ].filter(v => typeof v === "string" && v).join("\n");
}

export function activateAction18(name: string, source: string): () => void {
    if (name === "UnifiedCopy") return unified(source);
    const controller = new AbortController();
    const { signal } = controller;
    const item = (label: string, id: string, run: () => void) =>
        <Menu.MenuItem id={"hc-" + name + "-" + id} key={id} label={label} action={() => { if (!signal.aborted) run(); }} />;
    let nav = "message";
    let patch: NavContextMenuPatchCallback;
    switch (name) {
        case "CopyDMChannelID": {
            const label = required(source.match(/label: '([^']+)'/)?.[1]);
            nav = "user-context";
            patch = (children, { user }) => {
                const id = user && ChannelStore.getDMFromUserId(user.id);
                if (id) children.push(item(label, "dm", () => copy(id)));
            };
            break;
        }
        case "CopyEmbed": {
            const label = required(source.match(/label=\{`([^`]+)`\}/)?.[1]);
            patch = (children, { message }) => {
                const embeds = message?.embeds;
                if (!Array.isArray(embeds) || !embeds.length) return;
                children.push(<Menu.MenuItem label={label} id="hc-copy-embed">
                    {item("Plain text", "text", () => copy(embeds.map(embedText).join("\n\n") || JSON.stringify(embeds)))}
                    {item("JSON", "json", () => copy(JSON.stringify(embeds, null, 2)))}
                </Menu.MenuItem>);
            };
            break;
        }
        case "DestinyLFGJoinInviteCopier": {
            const translations = [["/join", "/invite"], ...Array.from(source.matchAll(/'\/join' \? '(\/\w+)' : '(\/\w+)'/g), m => [m[1], m[2]])];
            if (translations.length !== 5) throw Error("Missing Destiny translations");
            patch = (children, { message }) => {
                const content: string = message?.content ?? "";
                const matches = Array.from(content.matchAll(/\/(join|invite) +([^\/\r\n#]{1,40}#\d{4})\b/gi)).slice(0, 8);
                if (matches.length) children.push(<Menu.MenuItem label="Copy Destiny command" id="hc-copy-destiny">
                    {matches.flatMap(([, verb, player], i) => translations.map((pair, j) => {
                        const command = pair[verb.toLowerCase() === "join" ? 0 : 1] + " " + player;
                        return item(command, i + "-" + j, () => copy(command));
                    }))}
                </Menu.MenuItem>);
            };
            break;
        }
        case "AvatarDownloader": {
            const labels = Array.from(source.matchAll(/label="([^"]+)"/g), m => m[1]);
            if (labels.length !== 2) throw Error("Missing avatar controls");
            nav = "user-context";
            patch = (children, { user, guildId }) => {
                if (!user || !/^\d{1,20}$/.test(user.id)) return;
                const member = guildId && /^\d+$/.test(guildId) && GuildMemberStore.getMember(guildId, user.id)?.avatar;
                [user.avatar, member].forEach((hash, i) => {
                    if (i && !hash || hash && !/^(a_)?[a-f0-9]{32}$/.test(hash)) return;
                    const ext = hash?.startsWith("a_") ? "gif" : "png";
                    const prefix = i ? "guilds/" + guildId + "/users/" + user.id + "/avatars/" : "avatars/" + user.id + "/";
                    const index = Number(user.discriminator) ? Number(user.discriminator) % 5 : Number((BigInt(user.id) >> 22n) % 6n);
                    const path = hash ? prefix + hash + "." + ext + "?size=4096" : "embed/avatars/" + index + ".png";
                    children.push(item(labels[i], String(i), () => void download(path, user.id + (i ? "-server" : "") + "." + ext, signal)));
                });
            };
            break;
        }
        default: throw Error("Unknown action package");
    }
    addContextMenuPatch(nav, patch);
    return () => { controller.abort(); removeContextMenuPatch(nav, patch); };
}
