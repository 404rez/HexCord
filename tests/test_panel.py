"""Exercise the actual panel with fixture data and no Discord session."""
import sys,json
from pathlib import Path
from playwright.sync_api import sync_playwright

qa=Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chromium",headless=True)
    page=browser.new_page(offline=True,viewport={"width":1040,"height":810})
    page.set_default_timeout(2500)
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.goto((qa/"index.html").as_uri())
    page.wait_for_selector(".pd-entry")
    assert page.locator(".pd-entry").count()==733
    # Reproduce the upstream hover rule even when its stylesheet loads last.
    page.add_style_tag(content=".vc-addon-card:hover{transform:translateY(-1px);box-shadow:0 10px 20px black}")
    assert not page.locator(".pd-origin:visible, .pd-shortcuts:visible, .pd-disclosure:visible").count()
    page.evaluate("""() => {
        Object.assign(document.documentElement.dataset, {hcOrigins:"two", hcShortcuts:"true", hcWarnings:"true"});
        document.addEventListener("hc-mic-prefs",()=>window.openedMic=true,{once:true});
    }""")
    assert page.locator(".pd-origin:visible").count()>0 and page.locator(".pd-disclosure:visible").count()>0
    assert set(page.locator(".pd-origin:visible").all_text_contents())=={"Source · TestCord","Source · nightcord"}
    page.get_by_role("button",name="Microphone settings").press("Enter")
    assert page.evaluate("window.openedMic")
    page.evaluate("['hcOrigins','hcShortcuts','hcWarnings'].forEach(k=>delete document.documentElement.dataset[k])")
    card=page.locator(".vc-addon-card").first
    card.hover()
    assert card.evaluate("el=>getComputedStyle(el).boxShadow==='none' && getComputedStyle(el).transform==='none'")
    shell=page.locator(".pd-shell")
    assert shell.evaluate("el=>getComputedStyle(el).backgroundColor==='rgba(0, 0, 0, 0)'")
    theme=page.add_style_tag(content="body{--text-default:#14151a;--card-background-default:#fafafa;--background-surface-high:white;--background-base-lowest:#fff}")
    assert shell.evaluate("el=>getComputedStyle(el).color==='rgb(20, 21, 26)'")
    page.wait_for_function("getComputedStyle(document.querySelectorAll('.pd-entry')[4]).backgroundColor==='rgb(250, 250, 250)'")
    page.get_by_role("button",name="Filter by tags").click()
    assert page.locator(".pd-picker-search").evaluate("el=>getComputedStyle(el).backgroundColor==='rgb(255, 255, 255)'")
    page.keyboard.press("Escape")
    theme.evaluate("el=>el.remove()")
    def choose(label,value):
        page.get_by_role("button",name=label,exact=True).click()
        page.get_by_role("radio",name=value,exact=True).click()
        assert page.locator(".pd-popup").count()==0
    source="Filter by source or behavior"
    page.set_viewport_size({"width":756,"height":810})
    for label in ["Filter by status","Filter by tags",source]:
        button=page.get_by_role("button",name=label,exact=True)
        button.click()
        menu=page.locator(".pd-popup")
        b=button.bounding_box()
        m=menu.bounding_box()
        assert abs(b["x"]-m["x"])<1 and abs(b["width"]-m["width"])<1 and 2<m["y"]-b["y"]-b["height"]<9,(b,m)
        assert menu.evaluate("el=>el.contains(document.elementFromPoint(el.getBoundingClientRect().x+20,el.getBoundingClientRect().y+25))")
        page.keyboard.press("Escape")
        assert menu.count()==0
    page.get_by_role("button",name="Filter by status").click()
    page.keyboard.press("ArrowDown")
    page.keyboard.press("Enter")
    assert page.locator(".vc-addon-title").all_text_contents()==["Calendar"]
    choose("Filter by status","Show disabled")
    assert page.locator(".pd-entry").count()==729
    choose("Filter by status","Show enabled")
    assert page.locator(".pd-entry").count()==4
    page.get_by_role("button",name="Reset filters").click()
    page.get_by_role("button",name="Source catalog (1167)").click()
    page.get_by_role("button",name="Next",exact=True).click()
    page.get_by_label("Search catalog").fill("Catalog only")
    assert page.get_by_role("status").inner_text()=="266 matches"
    assert not page.locator(".pd-entry").count()
    page.get_by_label("Catalog review").select_option("overlap")
    assert page.get_by_role("status").inner_text()=="59 matches"
    page.get_by_label("Catalog review").select_option("")
    page.get_by_label("Search catalog").fill("MullvadDNS")
    page.get_by_role("button",name="Find CustomDNS").first.click()
    assert page.get_by_role("searchbox").input_value()=="CustomDNS"
    page.get_by_role("searchbox").fill("MullvadDNS")
    assert page.locator(".vc-addon-title").all_text_contents()==["CustomDNS"]
    page.get_by_role("button",name="Reset filters").click()
    page.get_by_role("button",name="Source catalog (1167)").click()
    page.get_by_role("button",name="Back to plugins").click()
    choose(source,"All types")
    page.get_by_role("button",name="Filter by tags").click()
    header=page.locator(".pd-picker-search")
    options=page.locator(".pd-choices")
    before=header.bounding_box()
    assert options.evaluate("el=>{el.scrollTop=117;return el.scrollTop>0}")
    assert header.bounding_box()==before
    assert header.evaluate("el=>getComputedStyle(el).backgroundColor==='rgb(23, 24, 27)'")
    assert options.bounding_box()["y"]>=before["y"]+before["height"]
    page.get_by_label("Search tags").fill("Comm")
    page.keyboard.press("Enter")
    command_cards = page.locator(".pd-entry .vc-addon-title").all_text_contents()
    assert 5 < len(command_cards) < 735 and "CommandStudio" in command_cards
    page.get_by_label("Search tags").fill("")
    page.get_by_role("checkbox",name="Chat",exact=True).click()
    assert page.locator(".pd-entry .vc-addon-title").all_text_contents()==["BoldText","CommandStudio","MessageScheduler","NewlinesInCommands","Nyaaa","SedEnhanced"]
    page.get_by_role("checkbox",name="Chat",exact=True).click()
    page.locator(".pd-top h2").click()
    assert not page.locator(".pd-popup").count()
    assert page.locator(".pd-entry .vc-addon-title").all_text_contents() == command_cards
    page.get_by_role("button",name="Reset filters").click()
    page.get_by_role("searchbox").blur()
    for width in [756,1040]:
        page.set_viewport_size({"width":width,"height":810})
        page.wait_for_function("document.querySelector('.pd-shell').offsetWidth >= innerWidth - 68")
        cards=page.locator(".pd-grid").first.locator(".pd-entry")
        bounds=[cards.nth(i).bounding_box() for i in range(9)]
        assert len(set(b["x"] for b in bounds))==3,bounds
        assert len(set(b["y"] for b in bounds))==3
        assert bounds[0]["width"] > (290 if width==1040 else 205)
    page.set_viewport_size({"width":1146,"height":920})
    page.wait_for_function("document.querySelector('.pd-shell').offsetWidth > 1080")
    assert page.locator(".pd-entry").first.bounding_box()["width"]>335
    page.screenshot(path=str(qa/"docs/images/settings.png"))
    page.get_by_role("button",name=source).click()
    page.screenshot(path=str(qa/"docs/images/filters.png"))
    page.keyboard.press("Escape")
    assert not page.locator(".pd-top [data-tone], .pd-tones").count()
    page.locator(".pd-preferences").locator("..").locator("summary").click()
    for tone in ["Crimson","Mint","Lavender","Silver"]:
        choose("Library accent",tone)
        assert page.locator(".pd-shell").get_attribute("data-tone")==tone
    page.locator(".pd-preferences").locator("..").locator("summary").click()
    page.get_by_role("button",name=source).click()
    page.get_by_label("Search types",exact=True).fill("pat")
    page.keyboard.press("Enter")
    assert page.get_by_role("button",name=source).inner_text()=="Patch"
    for name,count in [('Sends', 39), ('Style', 98), ('Patch', 83), ('Chat', 128), ('Local', 378), ('Built-in', 2), ('Copy', 7), ('All', 735)]:
        choose(source,"All types" if name=="All" else name)
        assert page.locator(".pd-entry").count()==count,name
    page.get_by_role("searchbox").fill("calculator")
    assert page.locator(".pd-entry").count()==1
    page.keyboard.press("Escape")
    assert page.get_by_role("searchbox").input_value()==""
    page.get_by_role("searchbox").fill("calculator")
    page.get_by_label("Calculator").uncheck()
    choose("Filter by status","Show enabled")
    assert page.get_by_text("No matches").is_visible()
    page.get_by_role("button",name="Reset filters").click()
    assert page.locator(".pd-entry").count()==735
    assert page.get_by_label("CommandsAPI").is_disabled()
    page.get_by_role("button",name="Compact view").click()
    assert page.locator(".vc-addon-note").first.is_hidden()
    for compact in [True,False]:
        for w in [320,390,768,1024,1440]:
            page.set_viewport_size({"width":w,"height":800})
            page.wait_for_function("document.querySelector('.fixture-pane').scrollWidth <= innerWidth")
        page.get_by_role("button",name="Compact view").click()
    assert not errors,errors
    fixture=browser.new_page(offline=True)
    fixture.set_content("""<div id="app-mount" style="--text-default:white"><button>Focus</button>
    <div class="fullScreen_demo"></div><form><div class="channelTextArea_demo"></div></form>
    <div class="layer_demo"><div class="menu_demo" style="box-shadow:0 0 4px red"></div></div>
    <div class="nitroUpsell_demo"></div></div>""")
    fixture.keyboard.press("Tab")
    visuals=json.loads(Path("overlay/visuals.json").read_text(encoding="utf8"))
    for name,selector,prop,value in [
        ("HideFormFullscreen","form","display","none"),
        ("PerformanceMode",".menu_demo","boxShadow","none"),
        ("HideNitroUpsells",".nitroUpsell_demo","display","none"),
        ("KeyboardNavigation","button","outlineWidth","3px")]:
        def current():
            return fixture.locator(selector).evaluate("(el,p)=>getComputedStyle(el)[p]",prop)
        before=current()
        style=fixture.add_style_tag(content=visuals[name][1])
        assert before!=value and current()==value,name
        style.evaluate("el=>el.remove()")
        assert current()==before
    fixture.add_script_tag(path=str(qa/"effects.js"))
    fixture.evaluate("effects.ClickSparkles.start()")
    fixture.locator("button").click()
    assert fixture.locator(".hc-spark").count()==6
    fixture.wait_for_selector(".hc-spark",state="detached")
    fixture.emulate_media(reduced_motion="reduce")
    fixture.locator("button").click()
    assert not fixture.locator(".hc-spark").count()
    fixture.evaluate("effects.ClickSparkles.stop(); effects.ElementHighlighter.start()")
    fixture.keyboard.down("Alt")
    fixture.keyboard.down("Shift")
    fixture.mouse.move(200,100)
    fixture.locator("button").hover()
    assert "BUTTON" in fixture.locator(".hc-inspector").text_content(timeout=1500)
    fixture.evaluate("effects.ElementHighlighter.stop()")
    assert not fixture.locator(".hc-inspector").count()
    fixture.evaluate("""() => {
        effects.MediaPlaybackSpeed.start();
        const v=document.createElement("video");
        document.body.append(v);
        Object.defineProperty(v,"currentSrc",{value:"blob:fixture"});
        v.playbackRate=1.5;
        v.dispatchEvent(new WheelEvent("wheel",{altKey:true,deltaY:-5}));
    }""")
    assert fixture.locator("video").evaluate("v=>v.playbackRate")==1.75
    fixture.evaluate("effects.MediaPlaybackSpeed.stop()")
    assert fixture.locator("video").evaluate("v=>v.playbackRate")==1.5
    fixture.emulate_media(reduced_motion="no-preference")
    fixture.set_content('<div id="app-mount"><nav class="guilds_example"></nav></div>')
    fixture.add_style_tag(content=visuals["Snowfall"][1])
    animation="el=>getComputedStyle(el,'::after').animationName"
    assert fixture.locator("nav").evaluate(animation)=="hcSnow"
    fixture.emulate_media(reduced_motion="reduce")
    assert fixture.locator("nav").evaluate(animation)=="none"
    browser.close()
    print("Panel filters, search, sample toggle, disabled dependency, density and responsive widths passed")
