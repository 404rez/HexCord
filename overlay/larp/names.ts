/*
 * Bytecord, an unofficial build of Vencord
 * Copyright (c) 2026 Bytecord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Discord writes your name in many places. This swaps it in every label, before it's drawn.
// Messages and text boxes are left alone, so what you or others wrote never changes.

import { escapeRegExp } from "@utils/text";

const LEAVE_ALONE = '[id^="message-content"], [class*="messageContent"], [class*="repliedTextContent"], [contenteditable="true"], textarea, script, style, #switch-accounts-submenu, [data-larp-account], .hc-larp, form, [role="textbox"]';

/** Shorter usernames are often normal words, so those are only swapped when they stand on their own. */
const MIN_IN_SENTENCE = 4;

interface Changed { original: string; shown: string; }

export class NameSwapper {
    private cleanUp?: ReturnType<typeof setTimeout>;
    private changed = new Map<Text, Changed>();
    private names = new Map<string, string>();
    private inSentence?: { username: string; pattern: RegExp; name: string; };
    private observer = new MutationObserver(records => {
        for (const record of records) {
            if (record.type === "characterData") this.check(record.target as Text);
            else record.addedNodes.forEach(node => this.checkAll(node));
        }
        // A label we remember keeps the whole screen it was on in memory, so the ones that are gone are let go soon after
        if (this.changed.size) this.cleanUp ??= setTimeout(() => {
            this.cleanUp = undefined;
            this.forgetRemoved();
        }, 3000);
    });

    start(names: Map<string, string>, username?: string) {
        this.observer.disconnect();
        this.names = names;
        this.inSentence = username && username.length >= MIN_IN_SENTENCE
            ? { username, pattern: new RegExp(`(?<![\\w.])${escapeRegExp(username)}(?![\\w]|\\.\\w)`, "g"), name: names.get(username)! }
            : undefined;
        this.forgetRemoved();
        for (const node of [...this.changed.keys()]) this.check(node);
        if (!names.size) return;

        this.checkAll(document.body);
        this.observer.observe(document.body, { childList: true, characterData: true, subtree: true });
    }

    stop() {
        this.start(new Map());
    }

    private swap(text: string) {
        const label = text.trim();
        const at = label.startsWith("@") ? "@" : "";
        const name = this.names.get(label.slice(at.length));
        if (name) return text.replace(label, () => at + name);
        const { inSentence } = this;
        return inSentence && text.includes(inSentence.username) ? text.replace(inSentence.pattern, () => inSentence.name) : text;
    }

    private check(node: Text) {
        const before = this.changed.get(node);
        // Discord may have written something new here since the last swap
        const original = before && node.data === before.shown ? before.original : node.data;
        const shown = this.swap(original);

        if (shown === original) this.changed.delete(node);
        else if (node.parentElement?.closest(LEAVE_ALONE)) return;
        else this.changed.set(node, { original, shown });

        if (node.data !== shown) node.data = shown;
    }

    private checkAll(root: Node) {
        if (root.nodeType === Node.TEXT_NODE) return this.check(root as Text);
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) this.check(walker.currentNode as Text);
    }

    private forgetRemoved() {
        for (const node of this.changed.keys()) {
            if (!node.isConnected) this.changed.delete(node);
        }
    }
}
