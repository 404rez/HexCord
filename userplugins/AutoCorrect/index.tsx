// SPDX-License-Identifier: GPL-3.0-or-later
// Based on TestCord / AutoCorrect by x2b. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    correction: { type: OptionType.BOOLEAN, description: "Request automatic correction where supported.", default: true },
    completion: { type: OptionType.BOOLEAN, description: "Allow platform suggestions.", default: false },
    capitalize: { type: OptionType.BOOLEAN, description: "Capitalize sentences on supported keyboards.", default: true }
});

const attributes = ["autocorrect", "autocomplete", "autocapitalize"];
const original = new Map<HTMLElement, (string | null)[]>();

function restore(editor: HTMLElement) {
    original.get(editor)?.forEach((value, i) => {
        if (value === null) editor.removeAttribute(attributes[i]);
        else editor.setAttribute(attributes[i], value);
    });
    original.delete(editor);
}

function focus(target: EventTarget | null) {
    if (!(target instanceof HTMLElement) || !target.matches('[contenteditable="true"][data-slate-editor="true"]')) return;
    if (!original.has(target)) original.set(target, attributes.map(attr => target.getAttribute(attr)));
    const { correction, completion, capitalize } = settings.store;
    target.setAttribute("autocorrect", correction ? "on" : "off");
    target.setAttribute("autocomplete", completion ? "on" : "off");
    target.setAttribute("autocapitalize", capitalize ? "sentences" : "off");
}

function onFocus(event: FocusEvent) {
    original.forEach((_, editor) => { if (editor !== event.target) restore(editor); });
    focus(event.target);
}

export default definePlugin({
    name: "AutoCorrect",
    description: "Request platform autocorrection, completion and capitalization in message editors.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Chat", "Accessibility"],
    settings,
    start() {
        document.addEventListener("focusin", onFocus);
        focus(document.activeElement);
    },
    stop() {
        document.removeEventListener("focusin", onFocus);
        original.forEach((_, editor) => restore(editor));
    }
});
