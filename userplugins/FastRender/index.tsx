// HexCord adaptation of TestCord · src/testcordplugins/FastRender/index.ts
/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "@utils/types";

const mergedRuns = new Map<Element, Element[]>();

function linkCss(el: Element): string | null {
    if (!(el instanceof HTMLLinkElement)) return null;
    if (el.rel !== "stylesheet" || el.disabled || el.media || el.onload != null || !el.sheet) return null;
    try {
        let css = "";
        for (const rule of Array.from(el.sheet.cssRules)) {
            if (rule instanceof CSSImportRule) return null;
            css += rule.cssText + "\n";
        }
        return /url\s*\(/i.test(css) ? null : css;
    } catch {
        // Cross-origin sheet: cannot read rules, leave it alone.
        return null;
    }
}

function merge(run: [Element, string][]) {
    if (run.length < 2) return;
    const style = document.createElement("style");
    style.dataset.fastRender = "1";
    style.textContent = run.map(([, text]) => text).join("\n");
    run[0][0].before(style);
    const originals: Element[] = [];
    for (const [el] of run) {
        const previous = mergedRuns.get(el);
        if (previous) {
            for (const original of previous) originals.push(original);
            mergedRuns.delete(el);
        } else {
            originals.push(el);
        }
        el.remove();
    }
    mergedRuns.set(style, originals);
}

function compact() {
    if (!started) return;
    let run: [Element, string][] = [];
    const flush = () => {
        if (run.length > 1) merge(run);
        run = [];
    };

    for (const el of Array.from(document.head.children)) {
        let css: string | null = null;
        if (el instanceof HTMLStyleElement) {
            css = mergedRuns.has(el) ? el.textContent : null;
        } else if (el instanceof HTMLLinkElement) {
            css = linkCss(el);
        }

        if (css != null) run.push([el, css]);
        else flush();
    }
    flush();
}

let timer: ReturnType<typeof setTimeout> | undefined;
let idleId: number | undefined;
let started = false;

function schedule() {
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(() => {
        timer = undefined;
        if (typeof requestIdleCallback === "function") {
            if (idleId !== undefined) cancelIdleCallback(idleId);
            idleId = requestIdleCallback(compact, { timeout: 5000 });
        } else {
            compact();
        }
    }, 1000);
}

function onLoad(e: Event) {
    if (e.target instanceof HTMLLinkElement && e.target.rel === "stylesheet") schedule();
}

export default definePlugin({
    name: "FastRender",
    description: "Merges stylesheets for faster rendering. May use more RAM, check Renderer RAM in Task Manager.",
    authors: [{ name: "nobody", id: 0n }, { name: "zfrancesck1", id: 456195985404592149n }],
    tags: ["Utility"],


    start() {
        if (started) return;
        started = true;
        document.addEventListener("load", onLoad, true);
        schedule();
    },

    stop() {
        started = false;
        document.removeEventListener("load", onLoad, true);
        if (timer !== undefined) clearTimeout(timer);
        timer = undefined;
        if (idleId !== undefined && typeof cancelIdleCallback === "function") cancelIdleCallback(idleId);
        idleId = undefined;

        for (const [style, originals] of mergedRuns) {
            for (const original of originals) style.before(original);
            style.remove();
        }
        mergedRuns.clear();
    }
});
