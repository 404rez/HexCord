"""Exercise the staged marketplace with pinned source responses and isolated browser storage."""
import hashlib
import json
from pathlib import Path
import sys
import urllib.request

from playwright.sync_api import sync_playwright, expect

qa = Path(sys.argv[1]).resolve()
cache = Path(sys.argv[2]) if len(sys.argv)>2 else None
assets = {}
manifest=json.loads(Path("overlay/logic/packages.json").read_text())
for row in manifest:
    if row["kind"]=="Local tool":continue
    url = "https://raw.githubusercontent.com/" + row["path"]
    if cache:
        data = (cache / row["name"]).read_bytes()
    else:
        with urllib.request.urlopen(url, timeout=12) as response:
            data = response.read(300001)
    assert len(data)<=300000 and hashlib.sha256(data).hexdigest()==row["sha"]
    assets[url] = data

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chromium", headless=True)
    page = browser.new_page(viewport={"width":1040,"height":820})
    page.set_default_timeout(10000)
    errors, attempts = [], []
    page.on("pageerror",lambda e:errors.append(str(e)))
    def download(route):
        url = route.request.url
        assert url in assets
        attempts.append(url)
        if len(attempts)==2:
            route.abort()
            return
        body = b"changed" if len(attempts)==3 else assets[url]
        route.fulfill(body=body,headers={"Access-Control-Allow-Origin":"*"})
    page.route("https://raw.githubusercontent.com/**",download)
    page.goto((qa/"index.html").as_uri())
    def button(name):
        return page.get_by_role("button",name=name,exact=True)
    def click(name):
        if name in ("All","External only","Exclude visual add-ons","Palette","Action","Style","Text","Collection","Interface","Lookup","Menu","Highlight","Picker","Notice"):
            search.fill("")
            button("Filter plugins").click()
            page.get_by_role("radio",name="All plugins" if name=="All" else name,exact=True).click()
            return
        if name=="Has adaptations":
            button("Repository status").click()
            page.get_by_role("radio",name=name,exact=True).click()
            return
        if name.startswith(("Disable ","Enable ","Remove ")):
            search.fill(name.split(" ",1)[1])
        button(name).click()
        if name.startswith(("Disable ","Enable ","Remove ")):
            expect(button(name)).to_have_count(0)
    click("Community plugins")
    assert not attempts
    search = page.get_by_label("Search community")
    def check_pages(expected):
        found=0
        while True:
            count=page.locator(".pd-community article").count()
            found+=count
            if not button("Next").count() or button("Next").is_disabled():break
            click("Next")
        assert found==expected,(found,expected)
    click("External only")
    check_pages(len(assets))
    click("Exclude visual add-ons")
    check_pages(sum(p["kind"] not in ("Style","Interface","Palette") for p in manifest))
    click("Palette")
    assert page.locator(".pd-community article").count()==22
    click("All")
    search.fill("GamingBlue")
    click("Select all matching")
    search.fill("copyfolder")
    click("Select all matching")
    click("Review CopyFolderId")
    click("Cancel")
    expect(button("Review & install (2)")).to_be_enabled()
    search.fill("")
    click("Select all matching")
    page.screenshot(path=str(qa/"docs/images/community.png"))
    n=len(manifest)
    def install(count):
        click(f"Review & install ({count})")
        action=button(f"Install selected ({count})")
        expect(action).to_be_disabled()
        expect(page.get_by_text("Third-party software.",exact=True)).to_be_visible()
        assert page.locator(".pd-community article a").count()==(len(assets) if count==n else count)
        page.get_by_label("I reviewed the selected").check()
        action.click()
    install(n)
    expect(page.get_by_role("status")).to_contain_text(f"Installed {n-2} of {n}",timeout=90000)
    assert len(attempts)==len(assets) and page.get_by_role("alert").count()==2
    assert not page.locator("style[data-hc-community]").count()
    assert page.evaluate("previewMenus.size")==0
    install(2)
    expect(page.get_by_role("status")).to_contain_text("Installed 2 of 2")
    assert len(attempts)==len(assets)+2 and not page.get_by_role("alert").count()
    click(f"Installed ({n})")
    fresh=json.loads(Path("catalog/community21.json").read_text())
    check_pages(n)
    fresh+=manifest[682:]
    # Exercise every installed adapter against the actual staged host storage.
    result=page.evaluate("""async names=>{
        const batch=await window.batchTest21.getMany(names.map(n=>"hexcord.addon."+n));
        const row=document.createElement("div");
        row.id="message-content-990";
        row.textContent="test #112233";
        document.body.append(row);
        const tested=[];
        try{
            for(let index=0;index<names.length;index++){
                const name=names[index];
                const local=batch[index];
                if(!local||local.enabled)throw Error("Unexpected initial state "+name);
                const release=window.batchTest21[index<463?"activate21":"activate22"](name,local.source);
                try{
                    const style=document.querySelector("style[data-hc21]");
                    if(style){
                        if(!style.sheet?.cssRules.length)throw Error("Invalid rules "+name);
                        if(![...style.sheet.cssRules].some(r=>r.style?.length>0))throw Error("Empty CSS "+name);
                    }else{
                        const children=[];
                        getSelection().selectAllChildren(row);
                        previewMenus.get("message")(children,{message:{id:"990",channel_id:"123",author:{id:"915"},content:row.textContent,embeds:[{rawTitle:"music"}]}});
                        if(!children[0]?.props.children?.length)throw Error("No menu "+name);
                    }
                    tested.push(name);
                }finally{release();}
                if(previewMenus.size||window.previewRender||document.querySelector("style[data-hc21]"))throw Error("Cleanup failed "+name);
            }
        }finally{row.remove();getSelection().removeAllRanges();}
        return tested;
    }""",[p["name"] for p in fresh])
    assert result==[p["name"] for p in fresh]
    print("New adapter lifecycle checks",len(result),flush=True)
    click("Enable HideAttachments")
    assert page.locator("style[data-hc21]").count()==1
    click("Disable HideAttachments")
    click("All")
    click("Enable CopyFolderId")
    assert page.evaluate("""() => {const children=[]; previewMenus.get('guild-context')(children,{folderId:12});
        return children[0].props.label;}""")=="Copy Folder ID"
    click("Disable CopyFolderId")
    assert page.evaluate("previewMenus.size")==0
    click("Enable GamingBlue")
    page.evaluate("""() => {let row=document.createElement('p');row.id='message-content-1';
        row.textContent='Gaming proGaming gaming';document.body.append(row);}""")
    page.wait_for_function("CSS.highlights.get('hc-gaming')?.size===2")
    click("Remove GamingBlue")
    assert not page.evaluate("CSS.highlights.has('hc-gaming')")
    page.evaluate("""() => {
        const picker=document.createElement("div");picker.id="gif-picker";
        picker.innerHTML='<div role="button"><span class="categoryName">Favorites</span></div><div role="button"><span class="categoryName">Cats</span></div>';
        const bar=document.createElement("div");bar.className='notice_example';bar.textContent="Hardware mute switch";
        document.body.append(picker,bar);
    }""")
    click("Enable HideGifCategories")
    assert page.locator('[data-hc-gif-category="hide"]').inner_text()=="Cats"
    assert page.locator('[data-hc-gif-category="keep"]').inner_text()=="Favorites"
    click("Disable HideGifCategories")
    assert page.locator("[data-hc-gif-category]").count()==0
    click("Enable HideMicMutedNotice")
    expect(page.locator(".notice_example")).to_be_hidden()
    page.locator(".notice_example").evaluate("node=>node.textContent='Other warning'")
    expect(page.locator(".notice_example")).to_be_visible()
    click("Disable HideMicMutedNotice")
    for row in json.loads(Path("overlay/logic/packages.json").read_text()):
        if row["kind"]=="Style":
            click("Enable "+row["name"])
            assert page.locator("style[data-hc-community]").evaluate("s=>s.sheet.cssRules.length>0")
            click("Disable "+row["name"])
    page.evaluate("""() => {
        const section=document.createElement('div');
        section.id="interface-fixture";
        section.className="theme-dark";
        section.innerHTML='<div class="privateChannels_a"><button class="closeButton_ab">close</button></div><span class="akaBadge_a">AKA</span><div class="chat_a"><div role="toolbar" class="hover-tools"></div><header><div role="toolbar"></div></header><div class="messagesWrapper_a"></div></div><div class="typing_a"></div><div class="rtcConnectionStatus_a"></div><textarea></textarea>';
        section.innerHTML+='<a href="/channels/12/34"><div class="linkTop_t"><span class="name_t">channel-name</span></div></a><div id="chat-messages-1"><video muted></video></div>';
        document.body.append(section);
    }""")
    page.evaluate("""() => {
        const area=document.createElement("section");
        area.id="hc20-fixture";
        area.innerHTML='<form><span class="placeholder_test"></span><button aria-label="Send a gift">gift</button></form><div id="chat-messages-42-75"><span id="message-content-75">&gt; green</span></div>';
        document.body.append(area);
        window.probe20=name=>{
            const content=document.getElementById("message-content-75");
            const samples={QuickDateTime:"1700000000",InsertTimestamp:"2026-05-01 12:34",TextNormalizer:"ＡＢＣ",FixInstagramLinks:"https://www.instagram.com/p/a",
                FixTwitterLinks:"https://x.com/user",SocialMediaLinkConverter:"https://threads.net/a",FixSocialMediaEmbeds:"https://reddit.com/r/a",
                EmbedFixer:"https://tumblr.com/blog",FixLinkEmbeds:"https://bsky.app/user",FixSocialMediaEmbed:"https://x.com/test",
                RemoveEmbed:"https://example.org",LinkGuard:"https://discord.example.org",LinkSaver:"https://example.org",
                SpotifyLinks:"https://open.spotify.com/track/abc",SteamAppLinks:"https://store.steampowered.com/app/123/"};
            content.textContent=samples[name]||"Example text <:bird:12345>";
            const selection=getSelection();
            selection.selectAllChildren(content);
            const children=[];
            const old=previewHost.ChannelStore.getChannel;
            previewHost.ChannelStore.getChannel=()=>({name:"test"});
            try{
                const message={id:"75",channel_id:"42",content:content.textContent,timestamp:new Date(),
                    author:{id:"42",username:"demo",getAvatarURL:()=>"https://cdn.discordapp.com/avatars/42/a.png"},
                    attachments:[{url:"https://cdn.discordapp.com/attachments/42/1/a.gif",width:12}],
                    embeds:[{rawTitle:"Example",url:"https://open.spotify.com/track/example"}],reactions:[{emoji:{name:"bird"},count:1}]};
                previewMenus.get("message")(children,{message});
                const items=children[0]?.props.children??[];
                const item=items.find(i=>i.props.id.startsWith("hc20-"+name+"-"));
                if(!item)return false;
                if(["MessageHider","HideMessageLocal","HideForMe","CollapseEmbeds","HideAvatars","SuppressEmbeds"].includes(name)){
                    item.props.action();
                    return document.querySelector("style[data-hc20]")?.sheet.cssRules.length>0;
                }
                return true;
            }finally{
                previewHost.ChannelStore.getChannel=old;
                selection.removeAllRanges();
                content.textContent="> green";
            }
        };
    }""")
    for row in json.loads(Path("overlay/logic/packages.json").read_text()):
        name=row["name"]
        if row.get("generation") in (21,22):continue
        if row["kind"] not in ("Palette","Interface","Text","Action"):
            continue
        click("Enable "+name)
        expect(button("Disable "+name)).to_be_enabled()
        if row.get("generation")==20:
            if page.evaluate("previewMenus.has('message')"):
                assert page.evaluate("n=>probe20(n)",name),name
            elif name in ("HideDMs","HideServers","HideSelectedFriends"):
                page.evaluate("""() => {
                    const items=[];
                    previewMenus.values().next().value(items,{channel:{id:"12",type:1},guild:{id:"34"},user:{id:"56"}});
                    items[0].props.action();
                }""")
            if page.locator("style[data-hc20]").count():
                assert page.locator("style[data-hc20]").evaluate("s=>s.sheet.cssRules.length>0"),name
            if name=="CustomMessagePlaceholder":
                page.get_by_label("Composer placeholder").fill("Local test")
                assert page.locator(".placeholder_test").get_attribute("data-hc-custommessageplaceholder")=="Local test"
            if name=="GreenText":
                assert page.locator("#message-content-75").evaluate("el=>getComputedStyle(el).color")=="rgb(120, 153, 34)"
            if name=="RemoveGiftButton":
                expect(page.get_by_label("Send a gift")).to_be_hidden()
        if row["kind"]=="Palette":
            assert page.locator("#interface-fixture").evaluate("el=>getComputedStyle(el).getPropertyValue('--background-primary').trim().startsWith('#')")
        if name=="HideAkaBadge":
            expect(page.locator(".akaBadge_a")).to_be_hidden()
        if name=="NoDMCloseButtons":
            expect(page.locator(".closeButton_ab")).to_be_hidden()
        if name=="DisableMiddlePaste":
            assert page.locator("#interface-fixture textarea").evaluate("el=>!el.dispatchEvent(new MouseEvent('mouseup',{button:1,cancelable:true,bubbles:true}))")
        if name=="HideDMSidebar":
            page.keyboard.press("Control+b")
            expect(page.locator(".privateChannels_a")).to_be_hidden()
        if name=="ScrollToTop":
            assert not page.locator(".hover-tools button").count()
            click("Scroll to Top")
            assert page.evaluate("window.jumped")=="123"
        if name=="CapitalizeChannels":
            assert page.locator(".name_t").get_attribute("data-hc-channel-display")=="Channel Name"
        if name=="LoopVideo":
            assert page.locator("#interface-fixture video").evaluate("node=>{node.dispatchEvent(new MouseEvent('mouseover'));return node.loop}")
        if name=="ShowPing":
            expect(page.locator(".rtcConnectionStatus_a")).to_have_text("84 ms")
        if name=="TypingDuration":
            expect(page.locator(".typing_a")).to_contain_text("s")
        if name in ("QuietFolders","HideGroupDMs"):
            assert page.evaluate("""folder=>{
                const children=[];
                previewMenus.get(folder?'guild-context':'gdm-context')(children,{folderId:456,channel:{type:3,id:456}});
                children[0].props.action();
                return Array.from(document.querySelectorAll('style')).some(el=>el.textContent.includes(folder?'guildsnav___456':'/channels/@me/456'));
            }""",name=="QuietFolders")
        click("Disable "+name)
        expect(button("Enable "+name)).to_be_enabled()
        assert not page.locator("style[data-hc-palette],style[data-hc20]").count()
        if row.get("generation")==20:
            assert page.evaluate("previewMenus.size===0"),name
    assert not page.locator("#interface-fixture video").evaluate("node=>node.loop")
    assert not page.locator(".name_t").get_attribute("data-hc-channel-display")
    expect(page.locator(".akaBadge_a")).to_be_visible()
    expect(page.locator(".privateChannels_a")).to_be_visible()
    expect(page.locator(".closeButton_ab")).to_be_visible()
    assert not page.locator("#interface-fixture [role=toolbar] button").count()
    assert not page.get_by_role("alert").count()
    page.evaluate("""() => {
        const area=document.createElement('section');
        area.id='hc-test';
        area.innerHTML='<div class="videoFrame_mock"></div><div class="membersWrap_mock">members</div><div style="--custom-gradient-color-1:red;--custom-gradient-color-2:blue"></div><button aria-label="Start Voice Call">Test call</button><a data-list-item-id="channels__12" href="/channels/1/12">Go</a>';
        area.addEventListener("click",event=>{event.preventDefault();window.hits++});
        window.hits=0;
        document.body.append(area);
    }""")
    for name in ("StreamZoom","MessageFocus","NormaliseRoleColours","ConfirmBeforeCall","NavigateOnMouseDown"):
        click("Enable "+name)
        if name=="StreamZoom":
            frame=page.locator(".videoFrame_mock")
            frame.evaluate("""el=>{
                el.dispatchEvent(new WheelEvent('wheel',{bubbles:true,ctrlKey:true,deltaY:-1}));
                window.panStart=new DOMMatrix(el.style.transform).m41;
                el.dispatchEvent(new MouseEvent('mousedown',{button:1,bubbles:true}));
                document.dispatchEvent(new MouseEvent('mousemove',{buttons:4,clientX:23}));
            }""")
            assert "scale(1.05)" in frame.evaluate("e=>e.style.transform")
            assert abs(frame.evaluate("e=>new DOMMatrix(e.style.transform).m41-panStart")-23)<0.01
        if name=="MessageFocus":
            page.keyboard.press("Control+Space")
            expect(page.locator(".membersWrap_mock")).to_be_hidden()
        if name=="NormaliseRoleColours":
            assert page.locator("#hc-test div").nth(2).evaluate("e=>getComputedStyle(e).getPropertyValue('--custom-gradient-color-2')")=="red"
        if name=="ConfirmBeforeCall":
            page.once("dialog",lambda d:d.dismiss())
            page.locator("#hc-test button").click()
            assert page.evaluate("hits")==0
            page.once("dialog",lambda d:d.accept())
            page.locator("#hc-test button").click()
            assert page.evaluate("hits")==1
        if name=="NavigateOnMouseDown":
            page.locator("#hc-test a").click()
            assert page.evaluate("hits")==2
        click("Disable "+name)
    assert not frame.evaluate("e=>e.style.transform")
    expect(page.locator(".membersWrap_mock")).to_be_visible()
    names=[r["name"] for r in json.loads(Path("catalog/text18.json").read_text())]
    for name in names:
        click("Enable "+name)
    page.evaluate("""() => {
        const host=document.createElement('section');
        document.body.append(host);
        window.msg={id:"123",channel_id:"42",content:"Ratio 1/2"};
        window.addEventListener("preview-refresh", ({detail})=>{
            if(detail.join(",")==="42,123") window.unmount=mountAccessory(host,msg);
        },{once:true});
    }""")
    metric=page.evaluate("""() => {
        const menu=previewMenus.get("message");
        const start=performance.now();
        let rows;
        for(let i=0;i<500;i++){
            const children=[];
            menu(children,{message:msg});
            rows=children[0].props.children;
        }
        const ms=performance.now()-start;
        rows.find(r=>r.props.id==="hc-preview-UnicodeFractions").props.action();
        return [rows.length,ms];
    }""")
    print("12 tools, 500 menu builds (items, ms)",metric)
    assert metric[0]==23
    expect(page.get_by_text("Ratio ½",exact=True)).to_be_visible()
    click("Disable UnicodeFractions")
    expect(page.get_by_text("Ratio ½",exact=True)).to_have_count(0)
    for name in names:
        if name!="UnicodeFractions":click("Disable "+name)
    assert page.evaluate("!window.previewRender && !previewMenus.has('message')")
    page.evaluate("unmount()")
    click("All")
    page.evaluate("""() => {
        const fixture=document.createElement('section');
        fixture.id="new-package-test";
        fixture.innerHTML='<div class="pictureInPictureVideo_test"></div><div class="sidebarList_a"><li><a href="/channels/123/events">Events</a></li></div><nav class="guilds_test">servers</nav><div class="bar_a"><div class="leadingGrow_x">bar</div></div><div class="channelTextArea_a"><div class="placeholder_abc">Message channel</div></div><section id="inline"></section>';
        document.body.append(fixture);
        window.renderTest=message=>window.unmountRow=mountAccessory(document.getElementById("inline"),message);
        window.openMenu=(key,props)=>{const children=[];previewMenus.get(key)(children,props);return children[0].props;};
        previewHost.SelectedGuildStore.getGuildId=()=>"670";
    }""")
    for record in json.loads(Path("catalog/interface19.json").read_text()):
        name=record["name"]
        click("Enable "+name)
        expect(button("Disable "+name)).to_be_enabled()
        if name=="CallTimeRange":
            page.evaluate("() => {renderTest({call:{endedTimestamp:123456},timestamp:1000});}")
            expect(page.locator("#inline")).to_contain_text("Call ran from")
        if name=="ShowMeYourTime":
            page.evaluate("""() => {
                const {children}=openMenu("user-context",{user:{id:"481"}});
                children.find(x=>x.props.label==="UTC+5").props.children[2].props.action();
                renderTest({author:{id:"481"}});
            }""")
            expect(page.locator("#inline")).to_contain_text("Local time")
        if name=="HideFriendActivity":
            page.evaluate('openMenu("user-context",{user:{id:"84"}}).action()')
            assert page.evaluate('previewHost.PresenceStore.getActivities("84").length===0 && previewHost.PresenceStore.getPrimaryActivity("85")===1')
        if name=="MuteLocally":
            page.evaluate('openMenu("guild-context",{guild:{id:"673"}}).action()')
            assert page.evaluate('previewHost.UserGuildSettingsStore.isMuted("673") && !previewHost.UserGuildSettingsStore.isMuted("674")')
        if name=="EasierSilentMessages":
            page.evaluate("""() => {
                const event=new Event('MESSAGE_CREATE');
                event.message={flags:4096,state:'SENDING',channel_id:'123',author:{id:'17'}};
                document.dispatchEvent(event);
            }""")
            page.wait_for_function('window.draftInsertion==="@silent "')
        if name=="QuoteOnStartup":
            assert " – " in page.evaluate("lastToast")
        if name=="NotificationPrompter":
            assert "all message notifications" in page.evaluate("lastToast")
        if name=="BetterPictureInPicture":
            assert page.locator(".pictureInPictureVideo_test").evaluate("""el=>{
                el.dispatchEvent(new WheelEvent("wheel",{deltaY:-100,bubbles:true}));
                const width=el.offsetWidth;
                el.dispatchEvent(new MouseEvent("dblclick",{altKey:true,bubbles:true}));
                return width===352 && el.offsetWidth===320;
            }""")
        if name=="RemoveEvents":
            expect(page.locator("#new-package-test li")).to_be_hidden()
        if name=="SingleTitleBar":
            expect(page.locator("#new-package-test .bar_a")).to_be_hidden()
        if name=="MinimizeServerSidebar":
            page.mouse.move(1000,1)
            assert page.locator(".guilds_test").evaluate("el=>el.offsetWidth===8")
        if name=="SaySomethingCute":
            assert page.locator(".placeholder_abc").evaluate("el=>getComputedStyle(el,'::before').content.includes('cute')")
        click("Disable "+name)
        if name in ("ShowMeYourTime","CallTimeRange"):
            expect(page.locator("#inline")).to_be_empty()
            page.evaluate("unmountRow()")
        assert not page.locator("style[data-hc-utility]").count()
        assert page.evaluate('!previewHost.UserGuildSettingsStore.isMuted("673") && previewHost.PresenceStore.getActivities("84").length===1')
    latest=[r["name"] for f in ("text19","action19") for r in json.loads(Path("catalog",f+".json").read_text())]
    for name in latest:
        click("Enable "+name)
    assert page.evaluate("""() => {
        const menu=openMenu("message",{message:{content:'Example text',id:'75',author:{username:'tester'}}});
        return menu.children.some(item=>item.props.id==='hc-text-FlipText');
    }""")
    for name in reversed(latest):
        click("Disable "+name)
    assert page.evaluate("!window.previewRender && !previewMenus.has('message')")
    click("All")
    click("Enable DiscordTeal")
    assert page.locator('style[data-hc-community="DiscordTeal"]').count()==1
    page.reload()
    page.wait_for_selector('style[data-hc-community="DiscordTeal"]',state="attached")
    assert len(attempts)==len(assets)+2
    click("Community plugins")
    click(f"Installed ({n-1})")
    click("Remove DiscordTeal")
    assert not page.locator("style[data-hc-community]").count()
    page.get_by_role("button",name="Directory (").click()
    assert page.locator(".pd-community article").count()==24
    click("Next")
    click("Previous")
    search.fill("OfficialStyleBadges")
    assert "1suliest-commits/betterdiscord-plugins" in page.locator(".pd-community").inner_text()
    click("Has adaptations")
    search.fill("UnreadBadgesRedux")
    assert "1Lighty/BetterDiscordPlugins" in page.locator(".pd-community").inner_text()
    search.fill("impossible search term 00000")
    assert not page.locator(".pd-community article").count()
    page.set_viewport_size({"width":390,"height":800})
    search.fill("")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors,errors
    browser.close()
print("Community bulk review, network failure, checksum refusal, retry, activation, cleanup, storage and directory passed")
