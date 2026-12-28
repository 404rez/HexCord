// SPDX-License-Identifier: GPL-3.0-or-later
// Based on OpenCord / AutoLanguageBlock by nnenaza. Copyright 2024–2026 Vendicated and contributors.
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { UserStore } from "@webpack/common";
import managedStyle from "./style.css?managed";

const vocabulary = {
    English: "hello thanks please because always everyone something really already sometimes",
    Spanish: "hola gracias porque cuando tengo siempre puedo quiero estoy también donde",
    Turkish: "merhaba selam lütfen teşekkürler nerede bugün evet hayır sonra şimdi",
    German: "hallo danke bitte nicht warum heute morgen aber immer jetzt etwas",
    French: "bonjour merci comment alors toujours pourquoi pour vous nous suis avec",
    Portuguese: "olá obrigado obrigada porque para você isso também estou muito tudo",
    Italian: "ciao grazie perché oggi sono come quando sempre molto questo anche",
    Russian: "привет спасибо как что когда почему сейчас тебе меня это тебя уже да",
    Dutch: "hallo bedankt niet waarom voor altijd vandaag morgen maar ook hoe",
    Polish: "cześć dzięki proszę jest nie ale tak kiedy bardzo dzisiaj już",
    Hindi: "नमस्ते धन्यवाद आप क्यों नहीं क्या आज हैं मुझे और है",
    Arabic: "مرحبا شكرا كيف اليوم لماذا أنا هذا نعم ماذا الآن على",
    Chinese: "你好 谢谢 怎么 可以 现在 什么 我们 这个 今天 没有",
    Korean: "안녕하세요 감사합니다 오늘 지금 저는 어떻게 좋아요 있어요 아니요",
    Japanese: "こんにちは ありがとう です どう ます これ ださい 何 私 今日"
};

const settings = definePluginSettings({
    language: { type: OptionType.SELECT, description: "Language to filter by common phrases.",
        options: Object.keys(vocabulary).map(value => ({ label: value, value, default: value === "English" })) },
    minimum: { type: OptionType.NUMBER, description: "Distinct phrases needed. Short messages may be missed.", default: 3 },
    bots: { type: OptionType.BOOLEAN, description: "Include bots.", default: false }
});

export default definePlugin({
    name: "AutoLanguageBlock",
    description: "Hide messages locally by a language keyword threshold without blocking accounts.",
    authors: [{ name: "nnenaza", id: 0n }],
    tags: ["Chat", "Privacy"],
    settings,
    managedStyle,
    dependencies: ["MessageAccessoriesAPI"],
    renderMessageAccessory({ message }) {
        const { language, minimum, bots } = settings.use(["language", "minimum", "bots"]);
        if (!message?.content || (!bots && message.author?.bot) || message.author?.id === UserStore.getCurrentUser()?.id) return null;
        const text = message.content.replace(/https?:\/\/\S+/gi, "").toLowerCase();
        const words = new Set(text.match(/[\p{L}\p{M}]+/gu));
        const phrases = vocabulary[language as keyof typeof vocabulary]?.split(" ") ?? [];
        const hits = phrases.filter(word => /^(Japanese|Chinese)$/.test(language) ? text.includes(word) : words.has(word));
        return hits.length >= Math.max(1, minimum) ? <span hidden className="hc-language-filter" /> : null;
    }
});
