// SPDX-License-Identifier: GPL-3.0-or-later
import { calculate, convert } from "./math";

const letters = Array.from("ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘQʀꜱᴛᴜᴠᴡxʏᴢ");
function graphemes(s: string) {
    return Array.from(new Intl.Segmenter(undefined,{granularity:"grapheme"}).segment(s), x => x.segment);
}
function formatPoll(input: string) {
    const [question,...items] = input.split("|").map(s => s.trim());
    if (!question || items.length < 2 || items.length > 9 || items.some(s => !s) ||
        new Set(items.map(s => s.toLowerCase())).size !== items.length)
        throw Error("Enter a question and 2–9 distinct options, separated by |.");
    return ["**"+question+"**",...items.map((s,i) => (i+1)+"️⃣ "+s)].join("\n");
}
function color(s: string) {
    const [tone,...rest] = s.split(/\s+/);
    const index = ["red","green","yellow","blue","magenta","cyan","white"].indexOf(tone.toLowerCase());
    if (index < 0 || !rest.length || s.includes("\x1b") || s.includes("`")) throw Error("Use a color then text, e.g. cyan Hello.");
    return "```ansi\n\x1b["+(index+31)+"m"+rest.join(" ")+"\x1b[0m\n```";
}
function decode(s: string) {
    try {
        return new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(s),x=>x.charCodeAt(0)));
    } catch { throw Error("Expected base64 containing UTF-8 text."); }
}
function timeAt(input:string) {
    try {
        return new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeStyle:"long",timeZone:input}).format(new Date());
    } catch { throw Error("Enter a timezone such as Asia/Tokyo."); }
}
function calendar(s: string) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(s) || +s.slice(0,4)<1000) throw Error("Enter a month as YYYY-MM.");
    const [y,m] = s.split("-").map(Number);
    const offset = (new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7;
    const days = new Date(Date.UTC(y,m,0)).getUTCDate();
    let out = s+"\nMo Tu We Th Fr Sa Su\n"+"   ".repeat(offset);
    for(let d=1;d<=days;d++) out+=String(d).padStart(2)+((offset+d)%7===0?"\n":" ");
    return out.trimEnd();
}
const tones:Record<string,string> = { j:"joking", hj:"half joking", s:"sarcastic", srs:"serious", gen:"genuine", nm:"not mad", pos:"positive", lh:"lighthearted", p:"platonic", t:"teasing" };
export const transforms: Record<string,(s:string)=>string> = {
    calculator: calculate, unitconverter: convert, decodebase64: decode, timezones: timeAt, calendar,
    claptext: s=>s.split(/\s+/).join(" 👏 "),
    smallcaps: s=>s.replace(/[a-z]/gi,c=>letters[c.toLowerCase().charCodeAt(0)-97]),
    reversetext: s=>graphemes(s).reverse().join(""),
    spaceout: s=>graphemes(s).join(" "),
    starify: s=>"｡ﾟ☆ "+s+" ☆ﾟ｡",
    colortext:color, pollmaker:formatPoll,
    writeuppercase: s=>s.replace(/(^|[.!?]\s+)(\p{L})/gu,(_,prefix,letter)=>prefix+letter.toUpperCase()),
    nocaps: s=>s.toLowerCase(),
    quotemessage:s=>s.split(/\r?\n/).map(line=>"> "+line).join("\n"),
    toneindicators:s=>s.replace(/(^|\s)\/(\w+)\b/g,(all,start,key)=>Object.hasOwn(tones,key)?start+"("+tones[key]+")":all),
    zerowidthsanitizer:s=>s.replace(/[\u200b\u2060\ufeff]/gu,""),
    normalizemessagelinks:s=>s.replace(/https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/channels\/(?:@me|\d+)\/\d+\/\d+/g,link=>link.replace(/^https:\/\/[^/]+/,"https://discord.com")),
    googlethat:s=>"https://www.google.com/search?q="+encodeURIComponent(s),
};
export function runTransform(key:string,input:string) {
    if (!input.trim() || input.length>2000 || !Object.hasOwn(transforms,key)) throw Error("Enter 1–2,000 characters.");
    const out=transforms[key](input.trim());
    if (!out.trim() || out.length>1900) throw Error("Result empty or too long. Try a shorter input.");
    return out;
}
