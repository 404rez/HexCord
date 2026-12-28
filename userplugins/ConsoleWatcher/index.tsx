// HexCord adaptation of OpenCord · src/esharqplugins/ConsoleWatcher/index.tsx
/*
 * ConsoleWatcher — أداة مطوّر لمراقبة أحداث الكونسول وجمعها للصيانة
 * Copyright (c) 2026 LOSTSTR
 *
 * مبنية على Equicord المرخّصة GPL-3.0-or-later وتخضع لنفس الرخصة. تعترض دوال
 * الكونسول أثناء التسجيل النشط فقط، ثم تستعيد الأصل بالكامل عند الإيقاف — بلا
 * تسريب ذاكرة ولا تأثير على عملية main (تعمل في طرف العرض فقط).
 *
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import definePlugin from "@utils/types";
import { Button } from "@components/Button";
import { useState } from "@webpack/common";
type Kind = "warn" | "error";
const rows = new Map<string, number>();
const undo: (() => void)[] = [];
let recording = false;
function record(kind: string) {
    if (!recording) return;
    const frames = new Error().stack?.split("\n").slice(3) ?? [];
    const caller = frames.map(row => row.match(/(?:^|\/)([\w.-]{1,80}\.js):(\d+):\d+/)?.slice(1).join(":")).find(Boolean);
    const key = kind + " · " + (caller ?? "unknown source");
    rows.set(key, (rows.get(key) ?? 0) + 1);
    if (rows.size > 150) rows.delete(rows.keys().next().value!);
}
function watch(level: Kind) {
    const original = console[level];
    const wrapped = (...args: unknown[]) => {
        original.apply(console, args);
        record(level);
    };
    console[level] = wrapped;
    undo.push(() => { if (console[level] === wrapped) console[level] = original; });
}
function error() { record("Window error"); }
function rejection() { record("Rejected promise"); }
function Panel() {
    const [list, set] = useState(Array.from(rows));
    return <div>
        <Button onClick={() => set(Array.from(rows))}>Refresh counts</Button>
        <Button onClick={() => { rows.clear(); set([]); }}>Clear</Button>
        {list.sort((a,b) => b[1] - a[1]).map(([k,v]) => <p key={k}>{k} × {v}</p>)}
    </div>;
}

export default definePlugin({
    name: "ConsoleWatcher",
    description: "Review local console warning and error frequencies by source without keeping message text.",
    authors: [{ name: "LOSTSTR and 3j_7", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Utility"],
    settingsAboutComponent: Panel,
    start() {
        recording = true;
        watch("warn");
        watch("error");
        window.addEventListener("error", error);
        window.addEventListener("unhandledrejection", rejection);
    },
    stop() {
        recording = false;
        for (const restore of undo.splice(0)) restore();
        window.removeEventListener("error", error);
        window.removeEventListener("unhandledrejection", rejection);
        rows.clear();
    }
});
