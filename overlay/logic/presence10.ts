// SPDX-License-Identifier: GPL-3.0-or-later
import { getUserSetting } from "@api/UserSettings";
import { showToast, UserStore } from "@webpack/common";

// Timed choices take priority over idle, quiet hours and voice. Restore only our own changes.
type Owner = "away" | "voice" | "quiet" | "command";
const priorities: Owner[] = ["command", "away", "quiet", "voice"];
const requests = new Map<Owner, string>();
let account = "", previous = "", applied = "";
let queue = Promise.resolve();

export function resetPresence() {
    account = previous = applied = "";
    requests.clear();
}

export function presence(owner: Owner, value?: string, restore = "previous") {
    const id = UserStore.getCurrentUser()?.id;
    if (!id) { resetPresence(); return Promise.resolve(false); }
    if (account !== id) { resetPresence(); account = id; }
    if (value) requests.set(owner, value);
    else if (!requests.delete(owner)) return Promise.resolve(true);

    const change = queue.then(async () => {
        if (id !== account || id !== UserStore.getCurrentUser()?.id) return false;
        const setting = getUserSetting<string>("status", "status");
        if (!setting) throw Error("Status setting missing");
        const current = setting.getSetting();
        if (applied && current !== applied) {
            // Manual changes take precedence until a new activation.
            requests.clear();
            previous = applied = "";
            if (owner !== "command" || !value) return false;
            requests.set(owner, value);
        }
        const next = priorities.map(k => requests.get(k)).find(Boolean);
        if (!next && !applied) return true;
        if (next && !previous) previous = current;
        const target = next || (restore === "previous" ? previous : restore);
        if (target && target !== current) await setting.updateSetting(target);
        if (id !== account) return false;
        applied = next || "";
        if (!next) previous = "";
        return true;
    }).catch(() => {
        showToast({ text: "Could not update Discord status.", variant: "critical" });
        return false;
    });
    queue = change.then(() => {});
    return change;
}
