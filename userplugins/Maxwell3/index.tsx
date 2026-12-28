/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
// HexCord adaptation of TestCord Maxwell3.
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";
const settings = definePluginSettings({
    count: { type: OptionType.SLIDER, markers: [1, 2, 3, 4, 5], default: 1, description: "Number of cats", onChange: render },
    size: { type: OptionType.SLIDER, markers: [24, 36, 48, 64, 80], default: 36, description: "Size in pixels", onChange: render },
    speed: { type: OptionType.SLIDER, markers: [4, 8, 12, 16, 20], default: 12, description: "Seconds per cycle", onChange: render },
    face: { type: OptionType.STRING, default: "🐈‍⬛", description: "Custom character or emoji", onChange: render }
});
let layer: HTMLDivElement | undefined;
const motion = matchMedia("(prefers-reduced-motion: reduce)");
function render() {
    if (!layer) return;
    layer.replaceChildren();
    const { count, size, speed, face } = settings.store;
    for (let i = 0; i < Math.min(5, count); i++) {
        const node = document.createElement("span");
        node.textContent = face.trim().slice(0, 10) || "🐈‍⬛";
        node.style.cssText = "position:absolute;bottom:0;left:" + (i * 13) + "%;font-size:" + Number(size) + "px;line-height:1";
        layer.append(node);
        if (motion.matches) continue;
        const positions = Array.from({ length: 5 }, (_, index) => ({
            transform: "translate(" + (Math.random() * 84 - i * 13) + "vw,-" + Math.random() * 85 + "vh) rotateY(" + index * 360 + "deg)"
        }));
        node.animate(positions, { duration: speed * 1000, direction: "alternate", easing: "ease-in-out", iterations: Infinity });
    }
}

export default definePlugin({
    name: "Maxwell3",
    description: "Scatter spinning, dancing cats across the Discord window. Choose their number, size and speed. Respects reduced motion.",
    authors: [{ name: "x2b and nnenaza", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    start() {
        layer ??= document.createElement("div");
        layer.style.cssText = "position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:99";
        layer.setAttribute("aria-hidden", "true");
        document.body.append(layer);
        motion.addEventListener("change", render);
        render();
    },
    stop() { motion.removeEventListener("change", render); layer?.remove(); layer = undefined; }
});
