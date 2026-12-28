"""Play the controls using real DOM events. Use --photos to refresh the two new previews."""

import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def photo(p, name):
    if "--photos" in sys.argv:
        p.screenshot(path=ROOT / "assets" / (name + ".jpg"), quality=88)


def test(p):
    errors = []
    p.on("pageerror", lambda e: errors.append(e.stack))
    p.on(
        "console", lambda m: errors.append(m.text[:300]) if m.type == "error" else None
    )
    p.set_default_timeout(12000)
    p.goto((ROOT / "index.html").as_uri() + "#push")
    p.evaluate("""()=>{
 const create=BattleView
 window.BattleView=(b,id,...args)=>{
   window.worldSim=b
   window.localUnit=b.units[id]
   return create(b,id,...args)
 }
 }""")
    assert p.locator("#rule").evaluate("el=>el.selectedIndex") == 3
    p.locator("#level button").first.click()
    p.locator("#go").click()
    p.wait_for_function("()=>window.worldSim?.time>.45")
    p.keyboard.press("n")
    p.keyboard.press("v")
    p.keyboard.down("w")
    p.wait_for_function("()=>localUnit.z<76")
    p.keyboard.up("w")
    photo(p, "push")
    p.wait_for_function(
        "()=>worldSim.units.filter(v=>v.leader===localUnit.id).length===4"
    )
    p.keyboard.press("c")
    p.wait_for_function("()=>localUnit.crouch")
    p.keyboard.press("m")
    assert p.locator("#request").is_disabled()
    p.locator("#tactics .actions button").click()
    p.keyboard.press("v")
    # Arrange all four uniforms for an inspection using the real scene, rigs and HUD.
    p.evaluate("""()=>{
 const u=localUnit,b=worldSim
 b.units.filter(v=>v.leader===u.id).forEach((v,i)=>Object.assign(v,
 {x:u.x-1.82+i*1.13,z:u.z-3.46-Math.sin(i)*.25,y:u.y,yaw:Math.PI+(i-1)*.22,
  pitch:-.04,move:i===3?4:0,role:i,crouch:i===0,hp:100,shield:1}))
 window.onstep=b.step
 b.step=()=>{}
 }""")
    p.wait_for_function(
        "()=>worldSim.units.filter(v=>v.leader===localUnit.id).length===4"
    )
    photo(p, "squad")
    p.evaluate("()=>worldSim.step=onstep")
    p.keyboard.press("n")
    p.wait_for_function("()=>!worldSim.units.some(v=>v.leader===0)")
    p.keyboard.press("f")
    p.wait_for_function("()=>localUnit.ride===1")
    p.keyboard.press("Digit2")
    p.keyboard.down("Enter")
    p.wait_for_function("()=>localUnit.coax && localUnit.overheat")
    p.keyboard.up("Enter")
    p.keyboard.press("2")
    p.wait_for_function("()=>!localUnit.coax")
    p.evaluate("()=>{localUnit.hp=132;localUnit.sinceHit=0}")
    p.keyboard.press("h")
    p.wait_for_function("()=>localUnit.repair&&localUnit.hp>139")
    p.keyboard.down("s")
    p.wait_for_function("()=>!localUnit.repair")
    p.keyboard.up("s")
    p.keyboard.press("f")
    p.wait_for_function("()=>localUnit.ride===0")
    for w, h in [(390, 844), (320, 640), (844, 390), (667, 320)]:
        p.set_viewport_size(dict(width=w, height=h))
        p.locator("#duck").tap()
        p.wait_for_function(
            "()=>document.getElementById('duck').getAttribute('aria-pressed')===String(localUnit.crouch)"
        )
        p.locator("#escort").tap()
        p.wait_for_function("()=>worldSim.units.some(v=>v.leader===0)")
        p.locator("#escort").tap()
        p.wait_for_function("()=>!worldSim.units.some(v=>v.leader===0)")
        issues = p.evaluate(
            """()=>[...document.querySelectorAll('#hud button,#stick')].filter(v=>v.offsetWidth).filter(v=>{
     const {x,y,width:w,height:h}=v.getBoundingClientRect()
     return x<0||y<0||x+w>innerWidth+1||y+h>innerHeight+1||!v.contains(document.elementFromPoint(x+w*.5,y+h*.5))
    }).map(v=>v.id||v.innerText)"""
        )
        assert not issues, (w, h, issues)
    assert not errors, errors
    print(
        "Breakthrough, squad, crouch, map credit, tank guns, overheating, repair, exit and four touch layouts passed."
    )


with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chromium")
    try:
        test(
            b.new_page(
                viewport={"width": 1440, "height": 900}, offline=True, has_touch=True
            )
        )
    finally:
        b.close()
