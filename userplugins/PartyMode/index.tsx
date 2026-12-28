/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2023 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/
// HexCord adaptation of Equicord PartyMode.
import definePlugin, { OptionType } from "@utils/types";
import { definePluginSettings } from "@api/Settings";

const settings = definePluginSettings({
    intensity: { type: OptionType.SELECT, description: "Party intensity", options: [
        { label: "Normal", value: 5, default: true }, { label: "Better", value: 8 }, { label: "Project X", value: 15 }
    ] }
});
let lastKey = 0, lastBurst = 0, count = 0;
const particles = new Set<HTMLElement>();
function input(e: Event) {
    if (!(e instanceof InputEvent) || e.isComposing || e.inputType !== "insertText" ||
        !(e.target instanceof Element) || !e.target.closest('[data-slate-editor="true"]') ||
        matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const now = performance.now();
    count = now - lastKey < 1400 ? count + 1 : 1;
    lastKey = now;
    if (count < (settings.store.intensity === 5 ? 5 : 2) || now - lastBurst < 350) return;
    count = 0;
    lastBurst = now;
    const rect = document.getSelection()?.focusNode?.parentElement?.getBoundingClientRect() ?? e.target.getBoundingClientRect();
    for (let i = 0; i < Math.min(15, settings.store.intensity); i++) {
        const p = document.createElement("span");
        p.style.cssText = "position:fixed;pointer-events:none;z-index:3000;width:5px;height:7px";
        p.style.left = rect.right + "px";
        p.style.top = rect.top + "px";
        p.style.background = ["#ff7b99", "#76ecbf", "#b2a1ff", "#ffcb81"][i % 4];
        document.body.append(p);
        particles.add(p);
        const a = p.animate([{ transform: "translate(0,0)" }, {
            transform: "translate(" + (Math.random() * 120 - 60) + "px,-" + (25 + Math.random() * 75) + "px) rotate(225deg)",
            opacity: 0
        }], { duration: 540, easing: "ease-out" });
        a.onfinish = a.oncancel = () => { p.remove(); particles.delete(p); };
    }
}
export default definePlugin({
    name: "PartyMode",
    description: "Celebrate typing streaks with small confetti bursts. Choose the intensity. Respects reduced motion.",
    authors: [{ name: "UwUDev", id: 0n }, { name: "HexCord", id: 0n }],
    tags: ["Appearance"],
    settings,
    start() { document.addEventListener("input", input); },
    stop() {
        document.removeEventListener("input", input);
        for (const p of particles) { p.getAnimations().forEach(a => a.cancel()); p.remove(); }
        particles.clear();
        lastKey = count = lastBurst = 0;
    }
});
