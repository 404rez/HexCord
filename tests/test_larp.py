"""Offline Larp regression tests using the staged plugin and mocked Discord APIs."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

qa = Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chromium", headless=True)
    page = browser.new_page(viewport={"width": 950, "height": 810})
    page.set_default_timeout(3000)
    page.route("https://**", lambda route: route.abort())
    errors = []
    page.on("pageerror", lambda error: (errors.append(str(error)), print(error.stack[:520])))
    page.goto((qa / "larp.html").as_uri())
    def click(name):
        page.get_by_role("button", name=name, exact=True).click()
    page.evaluate("""localStorage.setItem('hexcord.larp.v1.' + id, JSON.stringify({
        enabled:true,alias:'Nox', username:'nightowl',tabName:'Studio', badges:['bravery'],nitro:8, boost:9
    }))""")
    page.reload()
    expect(page.get_by_role("switch")).to_have_text("Enable Studio")
    assert page.evaluate("plugin.getProfileTag({id}) === 'nightowl'")
    expect(page.get_by_role("button", name="Selected (3)")).to_be_visible()
    # Match the centered flex column used in Discord settings. A block-only
    # fixture lets the panel stretch and misses intrinsic-width regressions.
    page.add_style_tag(content="#root{display:flex;flex-direction:column;align-items:center}")
    page.add_style_tag(content="""
        body {margin:0}
        #settings-pane { height:100vh; overflow-y:auto; padding-inline:24px; box-sizing:border-box }
        #root { max-width:696px; margin-inline:auto }
        #root > svg {display:none}
    """)
    for width, rows in [(1146, 1), (712, 1), (370, 2)]:
        page.set_viewport_size({"width": width, "height": 840})
        for section in ("Identity", "Connections", "Accounts", "Sharing", "Sidebar", "Badges"):
            click(section)
            layout = page.locator(".hc-larp").evaluate("""panel => ({
                width: panel.offsetWidth, parent: document.querySelector("#settings-pane").clientWidth - 48,
                rows: new Set([...panel.querySelectorAll('.hl-segments button')].map(b=>b.offsetTop)).size,
                overflow: panel.scrollWidth - panel.clientWidth
            })""")
            assert layout["width"] == layout["parent"], (section, layout)
            assert layout["rows"] == rows and layout["overflow"] <= 1, (section, layout)
            if section == "Sidebar" and width == 1146:
                page.screenshot(path=str(qa / "sidebar.png"))
                assert page.locator(".hl-icon-grid").bounding_box()["width"] > 1000
            if section == "Identity" and width == 1146:
                page.screenshot(path=str(qa / "identity.png"))
    page.set_viewport_size({"width": 950, "height": 810})
    page.get_by_placeholder("Search badges").fill("Bronze")
    click("Bronze Nitro (1 month)")
    expect(page.get_by_role("button", name="Selected (3)")).to_be_visible()
    page.get_by_placeholder("Search badges").fill("")
    page.evaluate("""async () => {
        const images = Array.from(document.querySelectorAll('.vc-larp-badge img'));
        await Promise.all(images.map(img => { img.loading='eager'; return img.decode(); }));
    }""")
    assert page.evaluate("plugin.saveBadgeHidden({badgeId:1,hidden:true}) && !plugin.badgeRow(id,[]).some(b=>b.id.startsWith('premium'))")
    assert page.evaluate("plugin.saveBadgeHidden({badgeId:1,hidden:false}) && plugin.saveBadgeOrder([12,1])")
    page.screenshot(path=str(qa / "badges.png"))
    click("Identity")
    page.get_by_placeholder("Use your account username").fill("moss")
    page.get_by_label("Member since").fill("2019-05-01")
    page.get_by_label("About me").fill("local")
    assert page.evaluate("larpProfile({userId:id}).bio==='local' && !larpProfile({userId:'other'}).bio")
    click("Connections")
    page.get_by_placeholder("Your roblox name").fill("test_user")
    click("Add")
    expect(page.get_by_role("button", name="Remove test_user")).to_be_visible()
    click("Accounts")
    click("Add account")
    page.get_by_placeholder("Username",exact=True).fill("extra")
    assert page.evaluate("plugin.switchAccount(plugin.withLarpAccounts([])[0].id) && plugin.getProfileTag({id})==='extra'")
    page.evaluate("plugin.switchAccount(id)")
    click("Sidebar")
    page.get_by_placeholder("Larp",exact=True).fill("Custom")
    page.locator(".hl-icon-grid button").nth(2).click()
    assert page.evaluate("larpTitle()==='Custom'")
    click("Sharing")
    page.set_viewport_size({"width": 370, "height": 800})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.set_viewport_size({"width": 950, "height": 810})
    assert page.evaluate("calls===0 && bio==='My bio'")
    click("Share my Larp")
    page.wait_for_function("calls===1")
    assert page.evaluate("readShared('guest',bio).username==='moss'")
    click("Stop sharing")
    page.wait_for_function("calls===2 && bio==='My bio'")
    page.reload()
    expect(page.get_by_role("switch")).to_have_text("Enable Custom")
    assert page.evaluate("plugin.getProfileTag({id})==='moss'")
    page.evaluate("window.id='100000000000000002';plugin.flux.CONNECTION_OPEN()")
    expect(page.get_by_role("switch")).to_have_text("Enable Larp")
    assert page.evaluate("!plugin.getProfileTag({id}) && plugin.withLarpAccounts([]).length===0")
    page.evaluate("window.id='100000000000000001';plugin.flux.CONNECTION_OPEN()")
    expect(page.get_by_role("switch")).to_have_text("Enable Custom")
    page.get_by_role("switch").click()
    assert page.evaluate("!plugin.getProfileTag({id}) && plugin.withLarpAccounts([]).length===0 && !larpProfile({userId:id}).bio")
    page.get_by_role("switch").click()
    assert page.evaluate("plugin.getProfileTag({id})==='moss' && plugin.withLarpAccounts([]).length===1")
    click("Reset profile")
    assert page.evaluate("!plugin.getProfileTag({id}) && larpTitle()==='Custom' && plugin.withLarpAccounts([]).length===0")
    page.evaluate("plugin.stop()")
    assert not errors, errors
    browser.close()
    print("Larp UI, migration, persistence, account isolation and mocked sharing passed")
