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
    assert page.locator(".pd-entry").count()==126
    page.get_by_label("Filter by source or behavior").select_option("All")
    page.get_by_label("Filter by tags").select_option("Commands")
    assert 0<page.locator(".pd-entry").count()<60
    page.get_by_role("button",name="Reset filters").click()
    page.get_by_role("searchbox").blur()
    for width in [756,1040]:
        page.set_viewport_size({"width":width,"height":810})
        cards=page.locator(".pd-grid").first.locator(".pd-entry")
        bounds=[cards.nth(i).bounding_box() for i in range(9)]
        assert len(set(b["x"] for b in bounds))==3,bounds
        assert len(set(b["y"] for b in bounds))==3
        assert bounds[8]["y"]+bounds[8]["height"]<810
    page.screenshot(path=str(qa/"settings.png"))
    for tone in ["Crimson","Mint","Lavender","Silver"]:
        page.get_by_role("button",name=tone,exact=True).click()
        assert page.locator(".pd-shell").get_attribute("data-tone")==tone
    for name,count in [("Sends",19),("Style",45),("Patch",15),("Chat",19),("Local",21),("Built-in",2),("Copy",7),("All",128)]:
        page.get_by_label("Filter by source or behavior").select_option(name)
        assert page.locator(".pd-entry").count()==count,name
    page.get_by_role("searchbox").fill("calc")
    assert page.locator(".pd-entry").count()==1
    page.keyboard.press("Escape")
    assert page.get_by_role("searchbox").input_value()==""
    page.get_by_role("searchbox").fill("calc")
    page.get_by_label("Calculator").uncheck()
    page.get_by_label("Filter by status").select_option("1")
    assert page.get_by_text("No matches").is_visible()
    page.get_by_role("button",name="Reset filters").click()
    assert page.locator(".pd-entry").count()==128
    assert page.get_by_label("CommandsAPI").is_disabled()
    page.get_by_role("button",name="Compact view").click()
    assert page.locator(".vc-addon-note").first.is_hidden()
    for compact in [True,False]:
        for w in [320,390,768,1024,1440]:
            page.set_viewport_size({"width":w,"height":800})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), w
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
    browser.close()
    print("Panel filters, search, sample toggle, disabled dependency, density and responsive widths passed")
