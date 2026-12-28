// HexCord adaptation of nightcord · src/nightcordplugins/ClientDiagnostics/index.tsx
/*
 * Nightcord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { copyWithToast } from "@utils/discord";
import { useEffect, useState } from "@webpack/common";

interface Sample { delay: number; frames: number; heap: number; }
const history: Sample[] = [];
let frame = 0;
let handle: ReturnType<typeof setInterval> | undefined;
function summary() {
    const last = history.at(-1);
    if (!last) return "Enable ClientDiagnostics and wait for a sample.";
    const max = Math.max(...history.map(s => s.delay));
    return history.length + " samples · " + last.frames + " fps · peak timer delay " + max + " ms · " +
        (last.heap ? "heap " + last.heap + " MiB (change " + (last.heap - history[0].heap) + " MiB)" : "heap unavailable");
}
function Panel() {
    const [report, set] = useState(summary);
    useEffect(() => {
        const timer = setInterval(() => set(summary()), 1000);
        return () => clearInterval(timer);
    }, []);
    return <div><p>{report}</p><Button onClick={() => copyWithToast(report)}>Copy metrics</Button>
        <Button onClick={() => { history.length = 0; set(summary()); }}>Reset</Button></div>;
}

export default definePlugin({
    name: "ClientDiagnostics",
    description: "Measure renderer stalls, JavaScript heap and frame timing over a rolling one-minute window.",
    authors: [{ name: "irritably", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settingsAboutComponent: Panel,
    start() {
        let then = performance.now(), count = 0;
        function tick() { count++; frame = requestAnimationFrame(tick); }
        frame = requestAnimationFrame(tick);
        handle = setInterval(() => {
            const ms = performance.now() - then;
            const heap = (performance as Performance & { memory?: { usedJSHeapSize: number; }; }).memory?.usedJSHeapSize ?? 0;
            if (!document.hidden && ms < 15000) history.push({
                frames: Math.round(count * 1000 / ms), delay: Math.max(0, Math.round(ms - 1000)), heap: Math.round(heap / 1048576)
            });
            if (history.length > 60) history.shift();
            count = 0;
            then = performance.now();
        }, 1000);
    },
    stop() { clearInterval(handle); cancelAnimationFrame(frame); history.length = 0; }
});
