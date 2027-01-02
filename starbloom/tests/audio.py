"""Listen to decoded, local Web Audio buses. No external audio files or server."""
from journey import sync_playwright,open_scene,errors,os

def soundscape(browser):
    p=open_scene(browser,1160,730)
    p.set_default_timeout(60000)
    p.on('pageerror',lambda e:print(e.stack[:650],flush=True))
    p.evaluate("check.jump('ocean');check.landAt(SB.waterways.index.get('water-长江 · 武汉港'));check.move(0)")
    assert not p.evaluate('!!SB.soundBed')
    p.keyboard.press('w')
    p.wait_for_function("SB.soundBed?.surface.context.state==='running'")
    durations=p.evaluate("""async()=>{
      const b=SB.soundBed;
      window.original=b;
      const lengths=await Promise.all(Object.values(b.loaded));
      const m=b.surface.context.createAnalyser();
      m.fftSize=4096;b.surface.connect(m);
      window.rms=()=>{
        const data=new Float32Array(m.fftSize);m.getFloatTimeDomainData(data);
        return Math.sqrt(data.reduce((s,x)=>s+x*x,0)/data.length);
      };
      return lengths;
    }""")
    assert all(10<d<18 for d in durations),durations
    p.wait_for_function("original.outside.river.gain.value>.45&&original.marine.gain.value>.53&&rms()>.005")
    print('PASS 3 embedded loops',durations,'s, river and boat RMS',round(p.evaluate('rms()'),5),flush=True)
    p.keyboard.press('t')
    p.wait_for_function("original.surface.gain.value<.002&&rms()<.001")
    p.keyboard.press('Escape')
    p.evaluate("check.port('city12');check.board('car');check.move(.05)")
    p.wait_for_function("original.outside.urban.gain.value>.34&&original.marine.gain.value<.08&&original.sfx.loops.engineGain.gain.value>.01")
    p.evaluate("check.port('home');check.move(.1)")
    p.wait_for_function('original.outside.grove.gain.value>.12')
    q=p.locator('[data-act="sound"]').first
    assert q.get_attribute('aria-pressed')=='true'
    q.evaluate('el=>el.click()')
    p.wait_for_function("original.surface.context.state==='suspended'")
    q.evaluate('el=>el.click()')
    p.wait_for_function("original.surface.context.state==='running'")
    assert p.evaluate("original===SB.soundBed&&Object.keys(original.sounds).length===3")
    print('PASS map pause, town motor, walking ambience, mute/resume with one shared context',flush=True)
    p.evaluate("check.port('rail-delta');check.board('train');check.passage();check.move(.04)")
    p.wait_for_function("original.rail?.enabled&&!original.rail.silent")
    assert p.evaluate('original.rail.ctx===original.surface.context')
    p.keyboard.down('Space')
    p.wait_for_function("original.rail.ringing&&rms()>.008")
    p.keyboard.up('Space')
    p.wait_for_function("!original.rail.ringing")
    p.keyboard.press('a')
    p.evaluate("for(let i=0;i<50;i++)check.move(.08)")
    p.wait_for_function('original.rail.rolling.volume.value>.02')
    p.keyboard.press('p')
    p.wait_for_function('!original.rail.enabled&&rms()<.002')
    p.keyboard.press('p')
    p.wait_for_function('original.rail.enabled')
    p.evaluate("check.port('home');check.move(.05)")
    p.wait_for_function('!original.rail.enabled')
    print('PASS original RailVista horn, moving train, paused cab and disembarkation',flush=True)
    assert not errors,errors
    p.close()

if __name__=='__main__':
    with sync_playwright() as api:
        b=api.chromium.launch(channel=os.getenv('STARBLOOM_BROWSER','chrome'),
            args=['--enable-unsafe-swiftshader','--disable-background-networking'])
        soundscape(b)
        b.close()
