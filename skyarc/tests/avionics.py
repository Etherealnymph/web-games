"""Local offline checks for the new flight deck and the eighth mission."""

from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def photo(page, title):
    if "--photos" not in sys.argv:
        return
    page.evaluate(
        "async()=>{for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)}"
    )
    page.screenshot(path=ROOT / "assets" / (title + ".jpg"), quality=87)


def play(browser, scene, phone=False):
    p = browser.new_page(
        offline=True,
        viewport=dict(width=390, height=844) if phone else dict(width=1440, height=900),
        has_touch=phone,
    )
    p.set_default_timeout(15000)
    errors = []
    p.on("pageerror", lambda e: errors.append(e.stack))
    p.on(
        "console", lambda m: errors.append(m.text[:230]) if m.type == "error" else None
    )
    p.goto((ROOT / "index.html").as_uri() + "#" + scene)
    p.evaluate(
        """()=>{const begin=SkyView;window.SkyView=(s,...a)=>{window.f=s; return window.v=begin(s,...a)}}"""
    )
    p.locator("#go").click()
    p.wait_for_function("()=>window.f?.time>.4")
    assert not errors, errors
    if scene == "manhattan":
        p.keyboard.press("v")
        p.locator("#switches").wait_for()
        p.locator('#switches [data-key="KeyG"]').click()
        p.wait_for_function("()=>f.gear")
        p.locator('#switches [data-key="KeyG"]').click()
        p.wait_for_function("()=>!f.gear")
        if not phone:
            p.wait_for_function("()=>f.time>3.5")
            photo(p, "cockpit")
        p.keyboard.press("m")
        p.locator("#poi").wait_for()
        assert p.locator("#poi option").count() >= 6
        p.locator("#poi").select_option(index=3)
        assert p.evaluate("()=>!!f.beacon")
        p.locator("#apRoute").click()
        p.wait_for_function("()=>f.auto")
        p.keyboard.press("t")
        p.wait_for_function("()=>!f.auto&&!f.beacon", timeout=60000)
        assert not p.evaluate("f.done")
        print(
            "Cab controls, real map and pilot handover over a New York landmark passed"
        )
    elif scene == "strike":
        p.locator("#bomb").tap() if phone else p.keyboard.press("b")
        p.wait_for_selector("#bombLens")
        p.wait_for_function("()=>f.shots.some(s=>s.bomb&&f.alt-s.alt>65)")
        if not phone:
            photo(p, "inset")
        p.locator("#bombLens").tap() if phone else p.locator("#bombLens").click()
        p.wait_for_function("()=>f.exercise.follow")
        assert p.locator("#returnPilot").is_visible()
        if phone:
            p.set_viewport_size(dict(width=720, height=340))
        p.locator("#returnPilot").tap() if phone else p.keyboard.press("z")
        p.wait_for_selector("#bombLens")
        assert not p.evaluate("f.exercise.follow")
        p.wait_for_selector("#bombLens", state="hidden", timeout=25000)
        assert p.evaluate("()=>!!f.exercise.lastImpact")
        print("Inset, fullscreen, return and splash passed, phone", phone)
    else:
        p.wait_for_function("()=>f.enemies.length===3 && f.exercise.spotted>0")
        p.keyboard.press("m")
        p.locator("#airspace").wait_for()
        photo(p, "search")
        p.locator("#mapDone").click()
        p.keyboard.down("w")
        p.keyboard.down("Shift")
        p.keyboard.press("x")
        p.wait_for_function("()=>f.exercise.pursuitTime>5")
        photo(p, "breakout")
        p.wait_for_function("()=>f.exercise.search||f.done", timeout=65000)
        p.wait_for_function("()=>f.done", timeout=58000)
        assert p.evaluate("f.winner"), p.evaluate("f.reason")
        print(
            "Hand-controlled pursuit, flares, full search timer and mission passed",
            p.evaluate("f.reason"),
        )
    assert not errors, errors
    p.close()


with sync_playwright() as w:
    b = w.chromium.launch(channel="chromium")
    try:
        for case in sys.argv[1:] or ["all"]:
            if case in ("all", "--photos"):
                for a in ("manhattan", "strike", "mobile", "escape"):
                    play(b, a if a != "mobile" else "strike", a == "mobile")
            else:
                play(b, case if case != "mobile" else "strike", case == "mobile")
    finally:
        b.close()
