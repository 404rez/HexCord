// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const root = resolve(process.argv[2]);
const { buildSync } = createRequire(join(root,"package.json"))("esbuild");
const src = buildSync({entryPoints:[join(root,"src/hexcord/text18.tsx")],write:false,bundle:true,
    external:["@api/*","@utils/*","@webpack/*"],format:"cjs"}).outputFiles[0].text;
const module = {exports:{}};
let clipboard, current;
let accessory;
const modules = {
    "@api/MessageUpdater":{updateMessage:assert.fail},
    "@api/MessageAccessories":{
        addMessageAccessory(id,fn){assert(!accessory);accessory=fn;},
        removeMessageAccessory(){accessory=null;}
    },
    "@api/ContextMenu":{
        addContextMenuPatch(id,fn){assert(!current);current={id,fn};},
        removeContextMenuPatch(id,fn){assert.equal(current.fn,fn);assert.equal(current.id,id);current=null;}
    },
    "@utils/discord":{async copyWithToast(text){clipboard=text;}},
    "@webpack/common":{Menu:{MenuItem:"item"},React:{createElement:(_,props,...children)=>({...props,children:children.flat()})},showToast:assert.fail}
};
runInNewContext(src, { module, require:key => modules[key] });
const {activateText18} = module.exports;
const cases = {
    Equius: ["strength", "D --> STRONGNESS"],
    Terezi: ["Aie", "413"],
    Gamzee: ["HI hi", "hI hI"],
    Eridan: ["Vow", "VVoww"],
    Feferi: ["really", "reely"],
    Vriska: ["great", "gr8"],
    Nepeta: ["perfect", ":33 < purrfect"],
    Sollux: ["I sit", "II 2iit"],
    FixMessagePT: ["Ola voce", "Olá você"],
    UnicodeFractions: ["2/4 2/11 1/0", "½ ²⁄₁₁ 1/0"],
    CartoonCussFilter: ["hell assistant", "#3)) assistant"]
};
let tested = 0;
for (const {name,sha,path} of JSON.parse(readFileSync(new URL("../catalog/text18.json", import.meta.url)))) {
    const file = join(root, "../addons18", name);
    const source = existsSync(file) ? readFileSync(file,"utf8") : await fetch("https://raw.githubusercontent.com/" + path).then(r => r.text());
    assert.equal(createHash("sha256").update(source).digest("hex"),sha);
    assert.throws(() => activateText18(name,""));
    const cleanup = activateText18(name,source);
    const children = [];
    current.fn(children,{message:{content:"secret",blocked:true}});
    assert.equal(children.length,0);
    const [input,expected] = cases[name.replace("TypingQuirk","")] ?? ["example"];
    const url = " https://example.com/hell";
    current.fn(children,{message:{content:input + url}});
    for(let repeat = 0; repeat < 2; repeat++) {
        clipboard = null;
        if(name === "Kaomoji") {
            assert.equal(children[0].children[0].children.length,51);
            children[0].children[0].children[0].action();
            assert(JSON.parse(source).joy.includes(clipboard.replace(/\\(.)/g,"$1")));
        } else {
            children[0].children[0].action();
            assert.equal(clipboard,expected+url,name+": "+clipboard);
        }
    }
    cleanup();
    assert(!current && !accessory);
    tested++;
}
assert.equal(tested,12);
console.log(tested, "community text packages passed");
