// SPDX-License-Identifier: GPL-3.0-or-later
// Local handlers for pinned sources in interface18.json. No downloaded program is evaluated.
export function activateInterface18(name: string, source: string): () => void {
    const controller = new AbortController();
    const { signal } = controller;
    const stop = () => controller.abort();

    if (name === "StreamZoom") {
        const step = Number(source.match(/const amount = (0\.05);/)?.[1]);
        if (!step) throw Error("Missing zoom increment");
        let current: HTMLElement | null = null;
        let x = 0, y = 0, zoom = 1;
        let original = "";
        let drag: { x: number; y: number; } | undefined;
        function reset() {
            if (current) current.style.transform = original;
            current = null;
            drag = undefined;
            zoom = 1;
            x = y = 0;
        }
        function frame(event: MouseEvent) {
            const el = event.target instanceof Element && event.target.closest<HTMLElement>('[class*="videoFrame_"]');
            if (!el) return;
            if (current !== el) {
                reset();
                current = el;
                original = el.style.transform;
            }
            return el;
        }
        function render(el: HTMLElement) {
            el.style.transform = "translate(" + x + "px," + y + "px) scale(" + zoom + ")";
        }
        document.addEventListener("wheel", event => {
            if (!event.ctrlKey || event.defaultPrevented || !event.deltaY) return;
            const el = frame(event);
            if (!el) return;
            event.preventDefault();
            const rect = el.getBoundingClientRect();
            const next = Math.min(10, Math.max(.1, zoom - Math.sign(event.deltaY) * step));
            x -= (event.clientX - rect.left - rect.width / 2) * (next / zoom - 1);
            y -= (event.clientY - rect.top - rect.height / 2) * (next / zoom - 1);
            zoom = next;
            render(el);
        }, { signal, passive: false });
        document.addEventListener("mousedown", event => {
            if (event.button !== 1 || !frame(event)) return;
            event.preventDefault();
            if (event.detail >= 2) return reset();
            drag = { x: event.clientX - x, y: event.clientY - y };
        }, { signal });
        document.addEventListener("mousemove", event => {
            if (!drag || !current) return;
            if (!(event.buttons & 4)) { drag = undefined; return; }
            x = event.clientX - drag.x;
            y = event.clientY - drag.y;
            render(current);
        }, { signal });
        document.addEventListener("mouseup", () => { drag = undefined; }, { signal });
        signal.addEventListener("abort", reset);
    } else if (name === "ConfirmBeforeCall") {
        const labels = source.match(/Start (?:Voice|Video) Call/g);
        if (!labels || labels.length !== 2) throw Error("Missing call labels");
        window.addEventListener("click", event => {
            if (event.button || !(event.target instanceof Element)) return;
            const button = event.target.closest('button,[role="button"]');
            const label = button?.getAttribute("aria-label");
            if (label && labels.includes(label) && !window.confirm(label + "?")) {
                event.preventDefault();
                event.stopImmediatePropagation();
            }
        }, { signal, capture: true });
    } else if (name === "NavigateOnMouseDown") {
        const prefix = source.match(/startsWith\('(guildsnav__)'\)/)?.[1];
        if (!prefix) throw Error("Missing navigation prefix");
        let pressed: HTMLElement | undefined;
        document.addEventListener("mousedown", event => {
            pressed = undefined;
            if (event.button || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey || event.defaultPrevented || !(event.target instanceof Element)) return;
            const link = event.target.closest<HTMLElement>('a[href^="/channels/"][data-list-item-id], [data-list-item-id^="' + prefix + '"]');
            if (!link || event.target.closest('button,[role=button],input')?.parentElement?.closest("[data-list-item-id]") === link) return;
            if (!/^(private-channels|channels__|guildsnav__\d+$)/.test(link.dataset.listItemId ?? "")) return;
            pressed = link;
            link.click();
        }, { signal });
        document.addEventListener("click", event => {
            if (!event.isTrusted || !event.detail || !pressed || !(event.target instanceof Node) || !pressed.contains(event.target)) return;
            pressed = undefined;
            event.stopImmediatePropagation();
            event.preventDefault();
        }, { signal, capture: true });
    } else if (name === "NormaliseRoleColours" || name === "MessageFocus") {
        const style = document.createElement("style");
        if (name === "NormaliseRoleColours") {
            const vars = [...new Set(source.match(/--custom-gradient-color-[123]/g))].sort();
            if (vars.length !== 3) throw Error("Missing role colors");
            style.textContent = '[style*="' + vars[1] + '"]{' + vars.slice(1).map(v => v + ":var(" + vars[0] + ")!important").join(";") + "}";
            document.head.append(style);
        } else {
            const code = source.match(/default: "Ctrl\+(Space)"/)?.[1];
            if (!code) throw Error("Missing focus shortcut");
            style.textContent = 'nav[class*="guilds_"],[class*="sidebar_"]:has([class*="sidebarList_"]),[class*="membersWrap_"],[class*="profilePanel_"],[class*="nowPlayingColumn_"],:has(>main[class*="chatContent_"])>aside{display:none!important}';
            window.addEventListener("keydown", event => {
                if (event.repeat || event.isComposing || !event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.code !== code) return;
                event.preventDefault();
                if (style.isConnected) style.remove();
                else document.head.append(style);
            }, { signal, capture: true });
        }
        signal.addEventListener("abort", () => style.remove());
    } else throw Error("Unknown interface package");
    return stop;
}
