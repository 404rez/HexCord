import {createRequire} from "node:module";
import {join,resolve} from "node:path";
import {readFileSync,writeFileSync} from "node:fs";

const host=resolve(process.argv[2]),qa=resolve(process.argv[3]);
const esbuild=createRequire(join(host,"package.json"))("esbuild");
const folder=join(host,"src/components/settings/tabs/plugins");
const tab=join(folder,"PrismPanel.tsx");
const raw=readFileSync(tab,"utf8");
const groups=JSON.parse(raw.match(/export const groups:.*?= (\{.*\});/)[1]);
const names=Object.keys(groups).sort();
const data=names.map(name=>{
    const dir=join(host,"src/userplugins",name);
    let code;
    try{code=readFileSync(join(dir,"index.ts"),"utf8");}catch{code=readFileSync(join(dir,"index.tsx"),"utf8");}
    return [name,JSON.parse(code.match(/description: (".*"),/)[1])];
});
writeFileSync(join(qa,"items.json"),JSON.stringify(data));
await esbuild.build({
    entryPoints:[resolve("preview.tsx")],bundle:true,outfile:join(qa,"preview.js"),
    nodePaths:[join(qa,"node_modules")],
    alias:{"@webpack/common":join(qa,"react.cjs"),"@panel":tab,"@data":join(qa,"items.json")},
    define:{"process.env.NODE_ENV":'"production"'},
    plugins:[{name:"offline-react",setup(build){
        build.onStart(()=>{writeFileSync(join(qa,"react.cjs"),'exports.React=require("react");');});
    }}]
});
writeFileSync(join(qa,"index.html"),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PrismDock • UI test</title><link rel="stylesheet" href="preview.css"><body><div id="root"></div><script src="preview.js"></script></body></html>`);
