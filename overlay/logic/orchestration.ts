// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted from TestCord OrchestratorAPI by x2b. Only roster snapshots can be delayed.
type Options = { menus: boolean; batch: boolean; };
const pending = new Map<string, () => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
const failures = new Map<Function, Map<string, number>>();
function flush() {
    timer = undefined;
    const queue = [...pending.values()];
    pending.clear();
    for (const run of queue) run();
}
export const runtime = {
    options: undefined as (() => Options) | undefined,
    skipped: 0,
    defer(name: string, run: () => void) {
        if (!this.options?.().batch || (name !== "StaffDetector" && name !== "OrbolayBridge")) return false;
        if (pending.has(name)) this.skipped++;
        pending.set(name, run);
        timer ??= setTimeout(flush, 80);
        return true;
    },
    cancel(name: string) { pending.delete(name); },
    paused() {
        let count = 0;
        for (const map of failures.values()) for (const n of map.values()) if (n >= 3) count++;
        return count;
    },
    blocked(fn: Function, menu: string) {
        return this.options?.().menus && (failures.get(fn)?.get(menu) ?? 0) >= 3;
    },
    forget(fn: Function) { failures.delete(fn); },
    success(fn: Function, menu: string) {
        const counts = failures.get(fn);
        counts?.delete(menu);
        if (!counts?.size) failures.delete(fn);
    },
    failed(fn: Function, menu: string, error: unknown) {
        if (!this.options?.().menus || (!failures.has(fn) && failures.size >= 256)) return;
        // Never skip callbacks using React hooks; that could change hook ordering.
        if (/hook/i.test(String(error)) || /\buse[A-Z]\w*/.test(Function.prototype.toString.call(fn))) return;
        const counts = failures.get(fn) ?? new Map<string, number>();
        if (counts.size < 64) counts.set(menu, (counts.get(menu) ?? 0) + 1);
        failures.set(fn, counts);
    },
    reset() { failures.clear(); this.skipped = 0; },
    stop() {
        this.options = undefined;
        clearTimeout(timer);
        flush();
        this.reset();
    }
};
