import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";

const host = resolve(process.argv[2]);
const larp = join(host,"src/plugins/larp");
const { buildSync } = createRequire(join(host,"package.json"))("esbuild");
const read = path => readFileSync(path,"utf8");
const sidebar = read(join(host,"src/plugins/_core/settings.tsx"));
assert.match(sidebar,/Component: LarpTab/);
assert.doesNotMatch(sidebar,/useLarpRow/);
for (const name of ["renderer.js","browser.js","vencordDesktopRenderer.js"]) {
    const map = JSON.parse(read(join(host,"dist",name+".map")));
    assert(map.sources.some(p=>p.endsWith("plugins/larp/index.tsx")),name);
}
assert(read(join(host,"dist/patcher.js")).includes("getRobloxId"));
const bundle = buildSync({
    stdin:{contents:'export * from "./share"; export * from "./links"; export * from "./badges";', resolveDir:larp},
    format:"cjs",bundle:true,write:false
});
const context = {module:{exports:{}},location:{host:"discord.com"},TextEncoder,TextDecoder,URL};
runInNewContext(bundle.outputFiles[0].text,context);
const { ALL_BADGES, encode, decode, readLink, withCode, withoutCode, findCode, readShared } = context.module.exports;
for (const id of ALL_BADGES.keys()) {
    const name = "nightowl";
    const sample = {badges:[id],username:name,created:"2020-03-03",connections:[{type:"steam",name:"example"}],hidden:[17]};
    const code = encode(sample);
    assert.equal(decode(code).badges[0],id);
    assert.equal(decode(code).created,sample.created);
    assert.equal(decode(code).hidden[0],17);
    const bio = withCode("Original bio",code);
    assert.equal(findCode(bio),code);
    assert.equal(withoutCode(bio),"Original bio");
    assert.equal(readShared("guest",bio).username,name);
    assert.equal(typeof withCode("x".repeat(190),code),"number");
}
assert.equal(readLink("steam","12345"),"https://steamcommunity.com/profiles/12345");
assert.equal(readLink("roblox","100"),"https://www.roblox.com/users/100/profile");
assert.equal(readLink("domain","javascript:alert(1)"),undefined);
assert.equal(readLink("domain","https://name:pass@example.com"),undefined);
console.log(ALL_BADGES.size+" badges round-tripped, sharing limits, links and bundle registration passed");
