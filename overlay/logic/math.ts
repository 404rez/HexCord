// SPDX-License-Identifier: GPL-3.0-or-later
// Small arithmetic grammar, with no executable expressions or property access.
export function calculate(input: string): string {
    if (input.length > 200) throw Error("Limit calculations to 200 characters.");
    const tokens = input.match(/(?:\d+\.?\d*|\.\d+)|\S/g) ?? [];
    let pos = 0;
    function atom(): number {
        const token = tokens[pos++];
        if (token === "-") return -atom();
        if (token === "+") return atom();
        if (token === "(") {
            const n = sum();
            if (tokens[pos++] !== ")") throw Error("Missing closing parenthesis.");
            return n;
        }
        if (!token || !/^\d|^\.\d/.test(token)) throw Error("Expected a number.");
        return Number(token);
    }
    function product() {
        let n = atom();
        while (["*", "/", "%"].includes(tokens[pos])) {
            const op = tokens[pos++];
            const b = atom();
            if (op !== "*" && b === 0) throw Error("Cannot divide by zero.");
            n = op === "*" ? n * b : op === "/" ? n / b : n % b;
        }
        return n;
    }
    function sum() {
        let n = product();
        while (tokens[pos] === "+" || tokens[pos] === "-") {
            const op = tokens[pos++];
            const b = product();
            n = op === "+" ? n + b : n - b;
        }
        return n;
    }
    const result = sum();
    if (pos !== tokens.length || !Number.isFinite(result)) throw Error("Check the expression.");
    return String(Number(result.toPrecision(14)));
}

const units: Record<string, [string,number]> = {
    mm:["length",.001], cm:["length",.01], m:["length",1], km:["length",1000],
    in:["length",.0254], ft:["length",.3048], yd:["length",.9144], mi:["length",1609.344],
    g:["mass",1], kg:["mass",1000], oz:["mass",28.349523125], lb:["mass",453.59237],
    s:["time",1], min:["time",60], h:["time",3600], d:["time",86400],
    c:["temp",1], f:["temp",1]
};
export function convert(input: string) {
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+))\s*([a-z]+)\s+(?:to\s+)?([a-z]+)$/.exec(input.trim().toLowerCase());
    const usage = "Use compatible units, e.g. 5 mi to km, 32 f to c, 2 lb to kg or 90 min to h.";
    if (!m) throw Error(usage);
    const [,value,from,to] = m;
    if (!Object.hasOwn(units,from) || !Object.hasOwn(units,to) || units[from][0] !== units[to][0]) throw Error(usage);
    const n = Number(value);
    let result = n * units[from][1] / units[to][1];
    if (from === "c" && to === "f") result = n*1.8+32;
    if (from === "f" && to === "c") result = (n-32)/1.8;
    if (!Number.isFinite(result)) throw Error(usage);
    return Number(result.toPrecision(11)) + " " + to;
}
