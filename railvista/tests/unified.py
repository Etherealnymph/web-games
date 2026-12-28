"""Shared driving desk and touch targets across cab, passenger and exterior cameras."""

from playwright.sync_api import sync_playwright
from browser import create, wait_frames
from equipment import CHECK


def unified(p, size):
    w, h = size
    p.set_viewport_size(dict(width=w, height=h))
    key, js = p.keyboard.press, p.evaluate

    def hit(k):
        p.locator(f"[data-panel={k}]").first.tap()
        wait_frames(p)

    assert p.locator("#north,#lower,#training,#disembark,#inputs").count() == 0
    key("2")
    if not js("railApp.paused"):
        key("p")
    assert p.locator("#master").is_visible()
    bounds = p.locator("#master").bounding_box()
    for i, keycode in enumerate("1234567890qu"):
        key(keycode)
        wait_frames(p)
        assert js("railApp.view.view") == i
        assert p.locator("#cabInputs").is_visible()
        assert p.locator("#master").bounding_box() == bounds
        assert not js(CHECK), (i, size, js(CHECK))
        assert js("""()=>{const {view,world:{cam}}=railApp
           return view.view===1 ? !cam.view?.enabled :
             cam.view?.enabled && cam.view.offsetY===view.deckHeight/2}""")
        assert p.locator("[data-panel=outside]").inner_text() == (
            "外景" if i == 1 else "驾驶室"
        )
        hit("desk")
        assert js("railApp.view.view") == i
        assert p.locator("[data-panel=settings]").is_visible()
        key("Escape")
        wait_frames(p)
        assert js("railApp.paused && !railApp.view.atDesk")
    # Check the panel switch remains selected across a view change.
    hit("desk")
    key("6")
    wait_frames(p)
    assert p.locator("[data-panel=sky]").is_visible()
    hit("desk")
    hit("outside")
    assert js("railApp.view.view===1")
    hit("outside")
    assert js("railApp.view.view===0")
    hit("views")
    p.locator('[data-view="2"]').tap()
    hit("views")
    assert p.locator("#coachTools").is_visible()
    assert js("""()=>{const menu=document.getElementById('views')
       return menu.clientWidth>=menu.scrollWidth-1 && menu.clientHeight>92}""")
    before = js("railApp.view.flip")
    p.locator("[data-do=side]").tap()
    assert js("railApp.view.flip") != before
    p.locator("#routeChart").tap()
    assert p.locator("#log").is_visible()
    key("Escape")
    key("1")
    key("z")
    wait_frames(p)
    assert not p.locator("#cabInputs").is_visible() and not js(
        "railApp.world.cam.view?.enabled"
    )
    key("z")
    wait_frames(p)
    assert p.locator("#cabInputs").is_visible()
    hit("more")
    p.wait_for_function("railApp.trip.effort>0 && railApp.trip.v>0 && !railApp.paused")
    hit("holdSpeed")
    key("4")
    wait_frames(p)
    assert js(
        "railApp.trip.holdSpeed>0 && !railApp.trip.auto && railApp.trip.effort===0"
    )
    hit("coast")
    assert js(
        "railApp.trip.holdSpeed===0 && !railApp.trip.power && !railApp.trip.brake"
    )
    hit("serviceBrake")
    assert js("railApp.trip.effort===-8")
    print(
        "All 12 camera controls, fitted projection, passenger menu, hide/restore, hold and V passed",
        size,
        flush=True,
    )


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium")
        errors = []
        for size in [(1280, 720), (390, 844), (720, 340)]:
            p = create(
                browser,
                errors,
                *size,
                True,
                "?view=1&mode=2&train=night&route=mist&hour=7",
            )
            unified(p, size)
            p.close()
        assert not errors, errors
        browser.close()
