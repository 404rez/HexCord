// SPDX-License-Identifier: GPL-3.0-or-later
// See action19.md for original authors and licenses. Source text is read only as data.
import { copyWithToast } from "@utils/discord";
import { saveFile } from "@utils/web";
import { ChannelStore, DraftType, SelectedChannelStore, UploadHandler, Menu, React, showToast } from "@webpack/common";
import { previewText, registerMessageTool } from "./messageTools";
import packages from "./packages.json";

function selectedText() {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount !== 1) return "";
    return selection.toString().trim();
}

function localTime(value: string) {
    if (!value) return Math.floor(Date.now() / 1000);
    const match = /^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d))?)?$/.exec(value);
    if (!match) return null;
    const [, y, m, d, h = "0", min = "0", s = "0"] = match;
    const time = new Date(+y, +m - 1, +d, +h, +min, +s);
    return time.getFullYear() === +y && time.getMonth() === +m - 1 && time.getDate() === +d &&
        time.getHours() === +h && time.getMinutes() === +min && time.getSeconds() === +s
        ? Math.floor(time.getTime() / 1000) : null;
}

const normalize = (value: string) => value.toLowerCase().replace(/[\s_-]/g, "");
const clean = (x: unknown) => typeof x === "string" ? x.slice(0, 2000).replace(/<[^>]*>|\[|\]/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&") : "";

async function lookup(wiki: boolean, endpoint: string, query: string, signal: AbortSignal) {
    const url = endpoint + (wiki ? new URLSearchParams({
        action: "query", format: "json", list: "search", origin: "*", srlimit: "3", srsearch: query
    }).toString() : encodeURIComponent(query));
    const response = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer", redirect: "error", signal });
    if (!response.ok) throw Error("Lookup unavailable");
    const data = await response.json();
    if (wiki) {
        const rows = data?.query?.search;
        if (!Array.isArray(rows)) throw Error("Invalid response");
        return rows.slice(0, 3).map(row => clean(row.title) + "\n" + clean(row.snippet)
            + "\nhttps://en.wikipedia.org/?curid=" + Number(row.pageid)).join("\n\n") || "No articles found.";
    }
    const row = Array.isArray(data?.list) && data.list.find((item: any) => clean(item?.definition));
    if (!row) return "No definition found.";
    return [clean(row.word), clean(row.definition), clean(row.example), clean(row.author)].filter(Boolean).join("\n");
}

export function activateAction19(name: string, source: string): () => void {
    const wiki = name === "WikiSearch";
    const endpoint = wiki ? source.match(/https:\/\/en\.wikipedia\.org\/w\/api\.php\?/)?.[0]
        : source.match(/https:\/\/api\.urbandictionary\.com\/v0\/define\?term=/)?.[0];
    const formats = [...source.matchAll(/name: "([^"]+)", value: "([tTdDfFR])"/g)];
    const height = Number(source.match(/parseInt\(number\) \|\| (\d+);/)?.[1]);
    const prefix = source.match(/https:\/\/github\.com\//)?.[0];
    const comic = source.match(/https:\/\/(xkcd)\.now\.sh/)?.[1];
    const limit = Number(source.match(/rawDescription\.length <= (50)/)?.[1]);
    const mirrors = name === "SocialEmbedFixer" ? [...source.matchAll(/services:\s*\[([\s\S]+?)\],\s*sourceHosts:\s*(\[[^\]]+\]),\s*serviceHosts:\s*(\[[^\]]+\])/g)].map(([, options, hosts, others]) => {
        const domains = JSON.parse(hosts) as string[];
        return { original: domains[0], hosts: domains.concat(JSON.parse(others)), providers: [...options.matchAll(/value: "([a-z.]+)"/g)].map(m => m[1]) };
    }) : [];
    const valid: Record<string, unknown> = {
        SocialEmbedFixer: mirrors.length === 2, YoutubeDescription: limit,
        SaveEmojiSource: source.includes("Save Image"), UploadFromLinks: source.includes("UploadFromLinks"),
        WikiSearch: endpoint, UrbanDictionary: endpoint, ShowMyTime: formats.length === 7,
        Pyramid: height === 5, SharePlugins: prefix, XkcdFetcher: comic
    };
    if (!Object.hasOwn(valid, name) || !valid[name]) throw Error("Missing action data");
    let active = true;
    let request: AbortController | undefined;
    const dispose = registerMessageTool(name, (children, props) => {
        const msg = props?.message;
        if (!active || !msg || msg.blocked) return;
        const text = selectedText();
        const show = (out: string) => {
            if (active) previewText(name, msg.channel_id, msg.id, msg.content, out);
        };
        const copy = (value: string) => void copyWithToast(value).catch(() => showToast({ text: "Clipboard unavailable" }));
        const item = (key: string, label: string, action: () => void) =>
            <Menu.MenuItem key={key} id={"hc-" + name + "-" + key} label={label} action={() => { if (active) return action(); }} />;
        const group = (label: string, items: React.ReactElement[]) => {
            if (items.length) children.push(<Menu.MenuItem id={"hc-" + name} label={label}>{items}</Menu.MenuItem>);
        };
        if (name === "YoutubeDescription") {
            for (const [index, embed] of (msg.embeds ?? []).slice(0, 5).entries()) {
                const description = embed?.rawDescription ?? embed?.description;
                if (typeof description !== "string" || !description ||
                    !/^https:\/\/(?:(?:www\.|m\.)?youtube\.com|youtu\.be)\//i.test(embed.url)) continue;
                const actions = [item("full" + index, "Full description", () => show(description))];
                if (description.length > limit) actions.unshift(item("short" + index, "Summary", () => show(description.slice(0, limit) + "…")));
                children.push(<Menu.MenuItem id={"hc-video-" + index} key={index} label={"YouTube · " + (embed.rawTitle || "Video " + (index + 1))}>{actions}</Menu.MenuItem>);
            }
        } else if (name === "SocialEmbedFixer") {
            const raw = text || msg.content?.trim();
            if (!raw || !/^https:\/\//i.test(raw) || /\s/.test(raw)) return;
            let url: URL;
            try { url = new URL(raw); } catch { return; }
            if (url.username || url.password || url.port) return;
            const host = url.hostname.replace(/^www\./, "");
            const service = mirrors.find(x => x.hosts.includes(host));
            if (!service) return;
            const path = service.original === "x.com"
                ? url.pathname.match(/^\/(?:i\/web|\w+)\/status\/\d+/)?.[0]
                : url.pathname.match(/^\/(?:[\w.]+\/)?(?:p|reels?|tv)\/[\w-]+/)?.[0].replace("/tv/", "/p/");
            if (!path) return;
            group("Copy social post via", [service.original, ...service.providers].filter(target => target !== host)
                .map(target => item(target, target, () => copy("https://" + target + path))));
        } else if (name === "SaveEmojiSource" || name === "UploadFromLinks") {
            const emoji = name === "SaveEmojiSource";
            const links = new Map<string, string>();
            const content = String(msg.content ?? "").slice(0, 8000);
            if (emoji) {
                for (const [, animated, label, id] of content.matchAll(/<(a?):(\w{1,32}):(\d{15,20})>/g)) {
                    const ext = animated ? "gif" : "png";
                    links.set("https://cdn.discordapp.com/emojis/" + id + "." + ext, label + "." + ext);
                }
            } else {
                for (const [url, file] of content.matchAll(/https:\/\/(?:cdn\.discordapp\.com|media\.discordapp\.net)\/attachments\/\d+\/\d+\/([\w.-]{1,120}\.(?:png|jpg|jpeg|webp|gif|mp4|mp3|ogg|wav|webm))(?:\?[\w=&%-]+)?(?=[\s>]|$)/gi))
                    links.set(url, file);
            }
            group(emoji ? "Save emoji" : "Review upload from link", [...links].slice(0, 10).map(([url, filename], index) =>
                item(String(index), filename, async () => {
                    request?.abort();
                    const task = request = new AbortController();
                    try {
                        const response = await fetch(url, { credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
                            signal: AbortSignal.any([task.signal, AbortSignal.timeout(15000)]) });
                        const size = Number(response.headers.get("content-length"));
                        if (!response.ok || !(size > 0 && size <= 8388608)) throw Error();
                        const blob = await response.blob();
                        if (!/^(?:image\/(?:png|gif|webp|jpeg)|(?:audio|video)\/(?:mp4|mpeg|ogg|wav|webm))$/i.test(blob.type) || blob.size > 8388608) throw Error();
                        if (task.signal.aborted) return;
                        const file = new File([blob], filename, { type: blob.type });
                        if (emoji) saveFile(file);
                        else {
                            if (SelectedChannelStore.getChannelId() !== msg.channel_id) throw Error();
                            await UploadHandler.promptToUpload([file], ChannelStore.getChannel(msg.channel_id), DraftType.ChannelMessage);
                        }
                    } catch {
                        if (!task.signal.aborted) showToast({ text: "Media unavailable or exceeds 8 MiB." });
                    }
                })));
        } else if (name === "SharePlugins") {
            const needle = normalize(text);
            if (needle.length < 2 || needle.length > 80) return;
            group("Copy community source", packages.filter(p => normalize(p.name).includes(needle)).slice(0, 15).map(p => {
                const [owner, repo, ...path] = p.path.split("/");
                const link = prefix + owner + "/" + repo + "/blob/" + path.join("/");
                return item(p.sha, p.name, () => copy(link));
            }));
        } else if (name === "ShowMyTime") {
            if (localTime(text) === null) return;
            group(text ? "Copy timestamp for " + text : "Copy current timestamp",
                formats.map(([, label, code]) => item(code, label, () => copy("<t:" + localTime(text) + ":" + code + ">"))));
        } else if (name === "Pyramid") {
            if (text && !/^(?:[1-9]|[1-3]\d|40)$/.test(text)) return;
            const size = text ? Number(text) : height;
            const build = () => Array.from({ length: size }, (_, i) => " ".repeat(size - i - 1) + "*".repeat(i * 2 + 1)).join("\n");
            group("ASCII pyramid (" + size + ")", [
                item("preview", "Preview", () => show(build())),
                item("copy", "Copy code block", () => copy("\x60\x60\x60\n" + build() + "\n\x60\x60\x60"))
            ]);
        } else if (name === "XkcdFetcher") {
            const open = (url: string) => window.open(url, "_blank", "noopener,noreferrer");
            const root = "https://" + comic + ".com/";
            const choices = [
                item("latest", "Latest", () => open(root)),
                item("random", "Random", () => open("https://c." + comic + ".com/random/comic/"))
            ];
            if (/^[1-9]\d{0,4}$/.test(text)) choices.push(item("number", "#" + text, () => open(root + text + "/")));
            group("Open xkcd comic", choices);
        } else if (text && text.length <= 100 && endpoint && !msg.content?.includes("||")) {
            const provider = wiki ? "Wikipedia" : "Urban Dictionary";
            const site = wiki ? "https://en.wikipedia.org/w/index.php?search=" : "https://www.urbandictionary.com/define.php?term=";
            const search = item("search", "Look up selection inline", async () => {
                request?.abort();
                const task = request = new AbortController();
                const timeout = setTimeout(() => task.abort(), 10000);
                task.signal.addEventListener("abort", () => clearTimeout(timeout), { once: true });
                show("Looking up selection…");
                try {
                    const result = await lookup(wiki, endpoint, text, task.signal);
                    if (!task.signal.aborted) show(result);
                } catch {
                    if (request === task) show("Lookup unavailable. Try again later.");
                } finally {
                    clearTimeout(timeout);
                    if (request === task) request = undefined;
                }
            });
            group(provider, [search, item("browser", "Search selection in browser",
                () => window.open(site + encodeURIComponent(text), "_blank", "noopener,noreferrer"))]);
        }
    });
    return () => {
        active = false;
        request?.abort();
        dispose();
    };
}
