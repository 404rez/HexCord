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
for row in json.loads(Path("overlay/logic/packages.json").read_text()):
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
    page.set_default_timeout(3500)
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
        button(name).click()
    click("Community plugins")
    assert not attempts
    search = page.get_by_label("Search community")
    click("Palette")
    assert page.locator(".pd-community article").count()==22
    click("All")
    search.fill("gaming")
    click("Select all matching")
    search.fill("copyfolder")
    click("Select all matching")
    click("Review CopyFolderId")
    click("Cancel")
    expect(button("Review & install (2)")).to_be_enabled()
    search.fill("")
    click("Select all matching")
    page.screenshot(path=str(qa/"community.png"))
    n=len(assets)
    def install(count):
        click(f"Review & install ({count})")
        action=button(f"Install selected ({count})")
        expect(action).to_be_disabled()
        expect(page.get_by_text("Third-party software.",exact=True)).to_be_visible()
        assert page.locator(".pd-community article a").count()==count
        page.get_by_label("I reviewed the selected").check()
        action.click()
    install(n)
    expect(page.get_by_role("status")).to_contain_text(f"Installed {n-2} of {n}",timeout=20000)
    assert len(attempts)==n and page.get_by_role("alert").count()==2
    assert not page.locator("style[data-hc-community]").count()
    assert page.evaluate("previewMenus.size")==0
    install(2)
    expect(page.get_by_role("status")).to_contain_text("Installed 2 of 2")
    assert len(attempts)==n+2 and not page.get_by_role("alert").count()
    click(f"Installed ({n})")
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
    for row in json.loads(Path("overlay/logic/packages.json").read_text()):
        name=row["name"]
        if row["kind"] not in ("Palette","Interface","Text","Action"):
            continue
        click("Enable "+name)
        expect(button("Disable "+name)).to_be_enabled()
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
        assert not page.locator("style[data-hc-palette]").count()
    assert not page.locator("#interface-fixture video").evaluate("node=>node.loop")
    assert not page.locator(".name_t").get_attribute("data-hc-channel-display")
    expect(page.locator(".akaBadge_a")).to_be_visible()
    expect(page.locator(".privateChannels_a")).to_be_visible()
    expect(page.locator(".closeButton_ab")).to_be_visible()
    assert not page.locator("#interface-fixture [role=toolbar] button").count()
    assert not page.get_by_role("alert").count()
    click("Enable DiscordTeal")
    assert page.locator('style[data-hc-community="DiscordTeal"]').count()==1
    page.reload()
    page.wait_for_selector('style[data-hc-community="DiscordTeal"]',state="attached")
    assert len(attempts)==n+2
    click("Community plugins")
    click(f"Installed ({n-1})")
    click("Remove DiscordTeal")
    assert not page.locator("style[data-hc-community]").count()
    page.get_by_role("button",name="Directory (").click()
    assert page.locator(".pd-community article").count()==25
    click("Next")
    click("Previous")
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
