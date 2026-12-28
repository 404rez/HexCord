import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";

const settings = readFileSync(resolve(process.argv[2], "src/plugins/_core/settings.tsx"), "utf8");
function patch(anchor, fixture, source = settings) {
    const start = source.indexOf(anchor);
    assert.ok(start >= 0);
    const [, pattern, replacement] = source.slice(start).match(/match: \/(.+)\/g?,\s+replace: "([^"]+)"/);
    const expression = new RegExp(pattern.replaceAll("\\i", "[a-zA-Z_$][\\w$]*"));
    assert.ok(expression.test(fixture));
    return fixture.replace(expression, replacement);
}

const rows = patch("BadgeMiniTooltip",
    'function render(p){let list=p.badges,a=0,b=0,c=0,d=0,e=0,f=0;memo(()=>{},[a,b,c,d,e,f]);if(0===list.length&&!a)return null;let overflow=b?0:Math.max(list.length-6,0);return p.badges.slice(0,6)}render(props)');
for (const enabled of [true,false]) {
    const result = runInNewContext(rows, {
        props:{badges:Array.from({length:21}, (_,i)=>i)},
        memo(){},$self:{useLarpRow:p=>enabled?p.badges:null}
    });
    assert.equal(result.length,enabled ? 21 : 6);
}
const header = patch("USER_PROFILE_PRONOUNS",
    "({user:u,guildId:g,displayName:u,onClickDisplayName:d,trailing:t})");
const u = {id:"100",username:"rez"};
const out = runInNewContext(header, {u,g:1,d:2,t:3,$self:{larpUser:user=>({...user,username:"nightowl"})}});
assert.equal(out.user.username,"nightowl");
assert.equal(u.username,"rez");
assert.equal(out.trailing,3);
console.log("Larp profile header and 21-badge overflow fixtures passed");

const api = readFileSync(resolve(process.argv[2], "src/plugins/_api/badges/index.tsx"), "utf8");
const getter = patch('getLegacyUsername(){', '({getBadges(){return[native]}}).getBadges()',api);
const native = {id:"native"};
const custom = {id:"hexcord-larp-bravery"};
const extra = {id:"unrelated"};
for(const local of [true,false]){
    const result = runInNewContext(getter,{native,$self:{getBadges:()=>local?[extra,custom]:[extra]}});
    assert.deepEqual(Array.from(result),local?[custom]:[extra,native]);
}
const display = api.match(/displayDirectory\(native: unknown\[\], userId: string\) \{([^}]+)\}/)[1];
const directory = patch('badge-directory-owned', 'null!=u?a.b.getBadges(u):[],[u]))',api).split(',[u]')[0];
for(const local of [true,false]){
    const $self = {
        displayDirectory:runInNewContext('(function(native,userId){'+display+'})'),
        getDirectoryBadges:()=>local?[{badge_id:"vc-100-hexcord-larp-bravery"}]:[]
    };
    const result=runInNewContext(directory,{$self,u:"100",a:{b:{getBadges:()=>[native]}}});
    assert.equal(result.length,1);
    assert.equal(local?result[0].badge_id:result[0].id,local?"vc-100-hexcord-larp-bravery":"native");
}
console.log("Profile and owned directory selection and fallback passed");
