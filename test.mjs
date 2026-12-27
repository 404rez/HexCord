import { strict as assert } from "node:assert";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve, join } from "node:path";
import { runInNewContext } from "node:vm";

const base = resolve(process.argv[2]);
const requireBase = createRequire(join(base,"package.json"));
const { transformSync } = requireBase("esbuild");
const registry = new Map();
const accessories = new Map();
const stubs = {
    "@api/Commands": { RequiredMessageOption: {}, findOption: (opts, name) => opts[name] },
    "@api/MessageAccessories": {
        addMessageAccessory: (id, render) => accessories.set(id,render),
        removeMessageAccessory: id => accessories.delete(id)
    },
    "@components/Text": { Text: "text" },
    "@utils/types": def => def
};
const create = (component, props, ...children) =>
    typeof component === "function" ? component(props) : children.flat(Infinity).join("");
for (const name of readdirSync("userplugins")) {
    const dir = join("userplugins",name);
    const file = readdirSync(dir).find(f=>/^index\.tsx?$/.test(f));
    const code = readFileSync(join(dir,file),"utf8");
    assert.equal(code,readFileSync(join(base,"src",dir,file),"utf8"));
    const context = {
        module: {exports:{}}, create,
        require(id) {
            if (id === "./style.css?managed") return readFileSync(join(dir,"style.css"),"utf8");
            if (!Object.hasOwn(stubs,id)) throw Error(id);
            return stubs[id];
        }
    };
    runInNewContext(transformSync(code,{loader:"tsx",jsxFactory:"create",format:"cjs"}).code, context);
    const plugin = context.module.exports.default;
    assert(!registry.has(plugin.name));
    assert(!plugin.enabledByDefault);
    registry.set(plugin.name,plugin);
}
assert.equal(registry.size,9);
assert.equal(registry.get("BoldText").commands[0].execute({message:"Ab1!"}).content,"𝐀𝐛𝟏!");
assert.equal(registry.get("VaporwaveText").commands[0].execute({message:"A 中!"}).content,"Ａ　中！");
const wc=registry.get("WordCount");
wc.start();
const render=accessories.get("word-count");
assert.equal(render({}),null);
assert.equal(render({message:{content:"a b c d e"}}),null);
assert.equal(render({message:{content:"a b c d e 🌻"}}),"6 words, 11 characters");
wc.stop();
assert.equal(accessories.size,0);
const css=[...registry.values()].filter(p=>p.managedStyle).map(p=>p.managedStyle);
assert.equal(new Set(css).size,6);
for (const style of css) assert(!/@import|url\s*\(|expression\s*\(/i.test(style));
for (const path of ["renderer.js","extension.js","vencordDesktopRenderer.js"]){
    const bundle=readFileSync(join(base,"dist",path),"utf8");
    for(const id of registry.keys()) assert(bundle.includes(id),id+" missing from "+path);
}
console.log("9 plugins passed offline checks in 3 bundles");
