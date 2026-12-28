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
    leettext:s=>s.replace(/[aeiost]/gi,c=>"431057"["aeiost".indexOf(c.toLowerCase())]),
    abbreviationexpander:s=>s.replace(/\b(brb|idk|imo|imho|btw|omw|ty|irl|tbh|afaik|fyi)\b/gi,c=>({brb:"be right back",idk:"I don't know",imo:"in my opinion",imho:"in my humble opinion",btw:"by the way",omw:"on my way",ty:"thank you",irl:"in real life",tbh:"to be honest",afaik:"as far as I know",fyi:"for your information"} as Record<string,string>)[c.toLowerCase()]),
    spacedout:s=>s.replace(/\s+/g," "),
    doubleemoji:s=>graphemes(s).map(c=>/\p{Extended_Pictographic}/u.test(c)?c+c:c).join(""),
    cleanchannelname:s=>s.toLowerCase().replace(/[^\p{L}\p{N}_]+/gu,"-").replace(/^-|-$/g,""),
    timestampmaker:s=>{
        if(!/^\d{1,11}$/.test(s)) throw Error("Enter Unix seconds.");
        return "<t:"+s+":R>";
    },
    wikilookup:s=>"https://en.wikipedia.org/wiki/Special:Search?search="+encodeURIComponent(s),
    bettertimemention:s=>{
        const match=/^<t:(\d{1,11})(?::[tTdDfFR])?>$/.exec(s);
        if(!match) throw Error("Enter a Discord timestamp.");
        return new Date(Number(match[1])*1000).toISOString();
    },
    fileconverter:s=>{
        if(!/^\d{1,15}$/.test(s)) throw Error("Enter bytes.");
        return (+s/1024).toFixed(2)+" KiB / "+(+s/1048576).toFixed(2)+" MiB";
    },
    splitlargemessages:s=>s.match(/[\s\S]{1,500}/gu)!.map((chunk,i)=>(i+1)+". "+chunk).join("\n\n"),
    deeplinks:s=>{
        if(!/^https:\/\/discord\.com\/channels\/(?:@me|\d+)\/\d+(?:\/\d+)?$/.test(s)) throw Error("Enter a Discord channel or message URL.");
        return s.replace("https://discord.com","discord://-");
    },
    safenumbers:s=>{
        if(!/^\d+$/.test(s)) throw Error("Enter digits.");
        return s.replace(/\B(?=(\d{3})+(?!\d))/g,",");
    },
    betterformattingredux:s=>s.replace(/[\\*_~|>\x60]/g,"\\$&"),
    richformatting:s=>s.split(";").map(t=>t.trim()).filter(Boolean).map(t=>"☐ "+t).join("\n"),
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
    shipcalc:s=>{
        const pair=s.split("|").map(n=>n.trim().toLowerCase()).sort();
        if(pair.length!==2 || !pair[0])throw Error("Enter two names separated by |.");
        const score=Array.from(pair.join("|")).reduce((v,c)=>(v*31+c.codePointAt(0)!)%101,0);
        return "Just for fun: "+score+"%";
    },
    vibecheck:s=>s+" / "+["Midnight arcade","Neon coastline","Cassette sunset","Rainy skyline"][Math.floor(Math.random()*4)],
    googlethat:s=>"https://www.google.com/search?q="+encodeURIComponent(s),
};
export function runTransform(key:string,input:string) {
    if (!input.trim() || input.length>2000 || !Object.hasOwn(transforms,key)) throw Error("Enter 1–2,000 characters.");
    const out=transforms[key](input.trim());
    if (!out.trim() || out.length>1900) throw Error("Result empty or too long. Try a shorter input.");
    return out;
}
