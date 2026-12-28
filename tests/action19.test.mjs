// SPDX-License-Identifier: GPL-3.0-or-later
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, join } from "node:path";
import { runInNewContext } from "node:vm";

const root = resolve(process.argv[2]);
const { transformSync } = createRequire(join(root,"package.json"))("esbuild");
const { code } = transformSync(readFileSync("overlay/logic/action19.tsx","utf8"),{format:"cjs",loader:"tsx",jsxFactory:"jsx"});
let saved, upload, selection, patch, clipboard, opened, preview, pending;
const imports = {
    "@utils/web": { saveFile: f => saved = f },
    "@webpack/common": { UploadHandler:{promptToUpload: files => upload=files[0]}, ChannelStore:{getChannel:()=>({})},
        DraftType:{ChannelMessage:1},SelectedChannelStore:{getChannelId:()=>"2"},Menu: { MenuItem: "item" }, showToast: assert.fail },
    "@utils/discord": { async copyWithToast(value) { clipboard = value; } },
    "./messageTools": {
        registerMessageTool(name, fn) { assert(!patch); patch = fn; return () => { patch = undefined; }; },
        previewText(name,channel,id,original,value) { preview = value; }
    },
    "./packages.json": JSON.parse(readFileSync("overlay/logic/packages.json"))
};
const module = { exports: {} };
runInNewContext(code, {
    module, URL, File, AbortSignal, require: id => imports[id], setTimeout, clearTimeout, AbortController, URLSearchParams,
    jsx: (_,props,...children) => ({ ...props,children:children.flat() }),
    window: {
        getSelection: () => ({ isCollapsed: !selection, rangeCount: 1, toString: () => selection }),
        open: url => { opened = url; }
    },
    fetch: async (url, opts) => {
        assert.equal(opts.credentials,"omit");
        assert.equal(opts.referrerPolicy,"no-referrer");
        if (url.startsWith("https://cdn.discordapp.com/")) return {ok:true, headers:{get:()=>"3"},blob:async()=>new Blob(["abc"],{type:"image/png"})};
        assert.match(url,/test(?:\+|%20)%26/);
        pending = opts.signal;
        return { ok:true,json: async () => ({
            list:[{ word:"test",definition:"[definition]",example:"Demo" }],
            query:{search:[{title:"Article",snippet:"<b>HTML</b>",pageid:4}]}
        }) };
    }
});
const build = (text, blocked=false, extra={}) => {
    selection = text;
    const items = [];
    patch(items,{message:{id:"1",channel_id:"2",content:"hello",blocked,...extra}});
    return items[0]?.children ?? [];
};
const rows = JSON.parse(readFileSync("catalog/action19.json"));
for (const { name,sha,path } of rows) {
    const local = join(root,"../addons19",name);
    const source = existsSync(local) ? readFileSync(local,"utf8") : await fetch("https://raw.githubusercontent.com/"+path).then(r=>r.text());
    assert.equal(createHash("sha256").update(source).digest("hex"),sha);
    const activate = module.exports.activateAction19;
    assert.throws(() => activate(name,""));
    const stop = activate(name, source);
    assert.equal(build("",true).length,0);
    if (name === "ShowMyTime") {
        assert.equal(build("2025-02-29").length,0);
        const choices = build("2024-02-29 12:30:01");
        assert.equal(choices.length,7);
        choices.at(-1).action();
        assert.equal(clipboard,"<t:"+new Date(2024,1,29,12,30,1).getTime()/1000+":R>");
    } else if (name === "SharePlugins") {
        build("Stream Zoom")[0].action();
        assert.match(clipboard,/^https:\/\/github.com\/Zam6969\/StreamZoom\/blob\/[0-9a-f]{40}\//);
    } else if (name === "Pyramid") {
        assert.equal(build("41").length,0);
        build("3")[0].action();
        assert.equal(preview,"  *\n ***\n*****");
        build("2")[1].action();
        assert(clipboard.includes(" *\n***"));
    } else if (name === "XkcdFetcher") {
        build("123")[2].action();
        assert.equal(opened,"https://xkcd.com/123/");
    } else if (name === "YoutubeDescription") {
        const menu = build("",false,{embeds:[{url:"https://youtu.be/abc",rawDescription:"z".repeat(75)}]});
        menu[0].action();
        assert.equal(preview.length,51);
        menu[1].action();
        assert.equal(preview.length,75);
    } else if (name === "SocialEmbedFixer") {
        build("https://vxtwitter.com/example/status/123?token=abc")[0].action();
        assert.equal(clipboard,"https://x.com/example/status/123");
        build("https://www.instagram.com/reel/abcd/")[0].action();
        assert.equal(clipboard,"https://vxinstagram.com/reel/abcd");
        assert.equal(build("https://abc.xyz/example/status/123").length,0);
    } else if (name === "SaveEmojiSource") {
        await build("",false,{content:"<:example:123456789012345678>"})[0].action();
        assert.equal(saved.name,"example.png");
    } else if (name === "UploadFromLinks") {
        assert.equal(build("",false,{content:"https://example.com/attachments/1/2/demo.png"}).length,0);
        await build("",false,{content:"https://cdn.discordapp.com/attachments/1/2/demo.png"})[0].action();
        assert.equal(upload.name,"demo.png");
    } else {
        const menu=build("test &");
        await menu[0].action();
        assert(preview.includes(name === "WikiSearch"?"Article\nHTML":"definition\nDemo"));
        menu[1].action();
        assert(opened.endsWith("test%20%26"));
        const waiting=menu[0].action();
        stop();
        assert(pending.aborted);
        await waiting;
    }
    stop();
    assert(!patch);
}
console.log(rows.length,"community actions passed pinned-source, preview, browser, clipboard and cleanup checks");
