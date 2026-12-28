// SPDX-License-Identifier: GPL-3.0-or-later
// Based on OpenCord / RobloxFilter by x2b. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { showToast } from "@webpack/common";

const settings = definePluginSettings({
    mask: { type: OptionType.BOOLEAN, description: "Replace matches with # instead of cancelling.", default: false },
    contact: { type: OptionType.BOOLEAN, description: "Include email addresses and international phone numbers.", default: true },
    threats: { type: OptionType.BOOLEAN, description: "Include explicit threats.", default: true },
    phishing: { type: OptionType.BOOLEAN, description: "Include common requests for account secrets.", default: true }
});

function check(message: { content: string; }) {
    const { mask, contact, threats, phishing } = settings.store;
    let text = message.content ?? "";
    const hide = (s: string) => "#".repeat(s.length);
    if (contact) text = text.replace(/\b[\w.+-]{1,64}@[\w.-]{1,128}\.[a-z]{2,20}\b|\+\d(?:[ -]?\d){8,14}\b/gi, hide);
    if (threats) text = text.replace(/\b(?:i(?:'ll| will)|we(?:'ll| will)) (?:kill|doxx?|swat|hurt) (?:you|him|her|them)\b/gi, hide);
    if (phishing) text = text.replace(/\b(?:send|share|paste|give)(?: me)? your (?:password|token|login code|backup codes?)\b/gi, hide);
    if (text === message.content || !message.content) return;
    showToast({ text: mask ? "Matched text was masked." : "Check the message for sensitive details or harmful phrases." });
    if (!mask) return { cancel: true };
    message.content = text;
}

export default definePlugin({
    name: "RobloxFilter",
    description: "Check sends and edits for threats, phishing phrases and personal contact details.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Privacy", "Chat"],
    settings,
    dependencies: ["MessageEventsAPI"],
    onBeforeMessageSend(_id, msg) { return check(msg); },
    onBeforeMessageEdit(_id, _messageId, msg) { return check(msg); }
});
