// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted from TestCord and OpenCord / GifCaptioner by benjii.
// Copyright (c) 2026 Vendicated and contributors.
import { Button } from "@components/Button";
import definePlugin from "@utils/types";
import { saveFile } from "@utils/web";
import type { RenderModalProps } from "@vencord/discord-types";
import { closeModal, Modal, openModal, React, TextInput } from "@webpack/common";
import { encoder } from "../../prismdock/gif12";

const modalKey = "hc-gif-captioner";
let enabled = false;

export function mediaURL(src: unknown) {
    if (typeof src !== "string") return;
    try {
        const url = new URL(src);
        if (url.protocol !== "https:" || url.port || url.username || url.password) return;
        if (/^(?:media\d*\.tenor\.com|(?:media|images-ext-\d+)\.discordapp\.net|cdn\.discordapp\.com|media\d*\.giphy\.com)$/.test(url.hostname))
            return url.href;
    } catch { return; }
}

export async function capture(source: HTMLVideoElement, caption: string, signal: AbortSignal) {
    const { videoWidth: w, videoHeight: h } = source;
    if (!w || !h || w * h > 4000000) throw Error("Preview unavailable or too large");
    const gif = encoder(w, h, caption);
    const started = performance.now();
    for (let i = 0; i < 90; i++) {
        if (signal.aborted || !enabled) return;
        const start = performance.now();
        gif.frame(source, 80);
        if (start - started >= 7000 || source.ended) break;
        await new Promise(resolve => setTimeout(resolve, Math.max(0, 80 - (performance.now() - start))));
    }
    if (!signal.aborted && enabled) saveFile(gif.finish());
}

function Editor({ modal, src }: { modal: RenderModalProps; src: string; }) {
    const [caption, setCaption] = React.useState("");
    const [status, setStatus] = React.useState("");
    const [busy, setBusy] = React.useState(false);
    const player = React.useRef<HTMLVideoElement>(null);
    const task = React.useRef<AbortController | null>(null);
    React.useEffect(() => {
        const video = player.current;
        return () => {
            task.current?.abort();
            if (video) {
                video.pause();
                video.removeAttribute("src");
                video.load();
            }
        };
    }, []);
    const video = /\.(mp4|webm|mov)(\?|$)/i.test(src);
    async function convert() {
        const work = task.current = new AbortController();
        setBusy(true);
        setStatus("Preparing GIF…");
        try {
            if (video) {
                const el = player.current!;
                el.currentTime = 0;
                await el.play();
                await capture(el, caption, work.signal);
            } else {
                const result = await fetch(src, { credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", signal: work.signal });
                const type = result.headers.get("Content-Type")?.split(";")[0] ?? "";
                const bytes = Number(result.headers.get("Content-Length"));
                if (!result.ok || !/^image\/(gif|webp|png)$/.test(type) || !bytes || bytes > 8388608) throw Error();
                const data = await result.arrayBuffer();
                if (data.byteLength > 8388608) throw Error();
                const decoder = new ImageDecoder({ type, data });
                try {
                    await decoder.tracks.ready;
                    let gif: ReturnType<typeof encoder> | undefined;
                    for (let i = 0; i < Math.min(decoder.tracks.selectedTrack.frameCount, 90); i++) {
                        if (work.signal.aborted || !enabled) return;
                        const { image } = await decoder.decode({ frameIndex: i });
                        try {
                            if (work.signal.aborted || !enabled) return;
                            if (image.displayWidth * image.displayHeight > 4000000) throw Error();
                            gif ??= encoder(image.displayWidth, image.displayHeight, caption);
                            gif.frame(image, Math.max(20, (image.duration ?? 100000) / 1000));
                        } finally { image.close(); }
                        await new Promise(resolve => setTimeout(resolve, 0));
                    }
                    if (gif && !work.signal.aborted && enabled) saveFile(gif.finish());
                } finally { decoder.close(); }
            }
            if (!work.signal.aborted) setStatus("GIF ready");
        } catch {
            if (!work.signal.aborted) setStatus("Unable to read preview. Try a smaller GIF or another provider.");
        } finally {
            if (!work.signal.aborted) setBusy(false);
        }
    }
    const style = { maxWidth: "100%", maxHeight: 280, display: "block" };
    return <Modal {...modal} title="Caption GIF">
        <TextInput aria-label="Top caption" maxLength={80} value={caption} onChange={setCaption} />
        <strong style={{ display: "block", overflowWrap: "anywhere" }}>{caption}</strong>
        {video ? <video ref={player} src={src} style={style} muted autoPlay playsInline crossOrigin="anonymous" /> :
            <img src={src} alt="GIF preview" style={style} referrerPolicy="no-referrer" crossOrigin="anonymous" />}
        <Button disabled={busy || !caption.trim()} onClick={convert}>Save GIF · up to 90 frames</Button>
        <p role="status">{status}</p>
    </Modal>;
}

declare const ImageDecoder: new (input: { type: string; data: ArrayBuffer; }) => {
    tracks: { ready: Promise<void>; selectedTrack: { frameCount: number; }; };
    decode(frame: { frameIndex: number; }): Promise<{ image: VideoFrame; }>;
    close(): void;
};

export default definePlugin({
    name: "GifCaptioner",
    description: "Open CC in the GIF picker to caption and save up to 90 frames of a compatible image or video preview locally.",
    authors: [{ name: "benjii", id: 0n }],
    tags: ["Media", "Utility"],
    patches: [{
        find: "renderGIF",
        replacement: {
            match: /children:\[(?=[\s\S]{0,150}this\.renderGIF\(\))/,
            replace: "children:[$self.caption(this.props?.src),"
        }
    }],
    caption(url: unknown) {
        if (!enabled) return null;
        const src = mediaURL(url);
        if (!src) return null;
        return <button type="button" title="Caption GIF" aria-label="Caption GIF"
            style={{ position: "absolute", zIndex: 2, left: 5, bottom: 5, padding: 4, color: "white", background: "#121212", borderRadius: 4 }}
            onClick={event => {
                event.stopPropagation();
                if (enabled) openModal(modal => <Editor modal={modal} src={src} />, { modalKey });
            }}>CC</button>;
    },
    start() { enabled = true; },
    stop() { enabled = false; closeModal(modalKey); }
});
