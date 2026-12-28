// SPDX-License-Identifier: GPL-3.0-or-later
// Based on TestCord / TeX by x2b. Copyright 2024–2026 Vendicated and contributors.
import definePlugin from "@utils/types";
import { React } from "@webpack/common";
import type { ReactNode } from "react";

// A bounded MathML subset. Unknown commands leave Discord's original code intact.
const symbols = new Map(Object.entries({
    alpha: "α", beta: "β", gamma: "γ", delta: "δ", theta: "θ", pi: "π", sigma: "σ", omega: "ω",
    sqrtSymbol: "√", sum: "∑", int: "∫", infty: "∞", pm: "±", cdot: "·", times: "×", ne: "≠",
    geq: "≥", leq: "≤", approx: "≈", to: "→", lambda: "λ", mu: "μ", phi: "φ"
}));

function math(source: string) {
    const tokens = source.match(/\\[a-zA-Z]+|\d+(?:\.\d+)?|[^\s]/gu) ?? [];
    let i = 0;
    const element = (tag: string, ...children: ReactNode[]) => React.createElement(tag, null, ...children);
    function item(depth: number): ReactNode {
        const token = tokens[i++];
        if (!token || depth > 16 || ["}", "_", "^"].includes(token)) throw Error("Incomplete expression");
        if (token === "{") {
            const body = row(depth + 1);
            if (tokens[i++] !== "}") throw Error("Missing brace");
            return body;
        }
        if (token === "\\frac") return element("mfrac", item(depth + 1), item(depth + 1));
        if (token === "\\sqrt") return element("msqrt", item(depth + 1));
        const value = token.startsWith("\\") ? symbols.get(token.slice(1)) : token;
        if (!value) throw Error("Unsupported command");
        return element(/^\d/.test(value) ? "mn" : /^\p{L}$/u.test(value) ? "mi" : "mo", value);
    }
    function row(depth: number): ReactNode {
        const children: ReactNode[] = [];
        while (i < tokens.length && tokens[i] !== "}") {
            let base = item(depth);
            let sub: ReactNode, sup: ReactNode;
            while (tokens[i] === "_" || tokens[i] === "^") {
                if (tokens[i++] === "_") sub = item(depth + 1);
                else sup = item(depth + 1);
            }
            if (sub && sup) base = element("msubsup", base, sub, sup);
            else if (sub || sup) base = element(sub ? "msub" : "msup", base, sub ?? sup);
            children.push(base);
        }
        return element("mrow", ...children);
    }
    try {
        const output = row(0);
        return i === tokens.length ? element("math", output) : null;
    } catch { return null; }
}

export default definePlugin({
    name: "TeX",
    description: "Typeset common TeX expressions from inline code in a local math preview.",
    authors: [{ name: "x2b", id: 0n }],
    tags: ["Chat", "Utility"],
    dependencies: ["MessageAccessoriesAPI"],
    renderMessageAccessory({ message }) {
        const content = message?.content;
        if (typeof content !== "string" || !content.includes("\x60$") || content.includes("||") || content.includes("\x60\x60\x60")) return null;
        const nodes: ReactNode[] = [];
        for (const match of content.matchAll(/\x60(\${1,2})([^$\x60\n]{1,300})\1\x60/g)) {
            const output = math(match[2]);
            if (output) nodes.push(<div key={match.index} style={{ overflowX: "auto", fontSize: match[1].length === 2 ? 22 : 17 }}>{output}</div>);
            if (nodes.length === 4) break;
        }
        return nodes.length ? <div>{nodes}</div> : null;
    }
});
