"""Exercise the active Earth lab controls end-to-end, without replacing model data."""
from journey import open_scene, errors, sync_playwright, os


def circuit(page):
    results=page.evaluate("""()=>{
      check.port('chip');
      const f=check.field,g=check.ground,C=SB.games.Circuit;
      const act=i=>{if(!f.command(i))throw Error('missing command '+i);};
      const state=()=>f.session.state;
      const results=[];
      for(let k=0;k<8;k++){
        if(k)act(0);
        let steps=[];
        const visit=()=>{act(4);for(let j=0;j<600&&g.cruising;j++)check.move(.074);};
        for(let j=0;j<12&&!state().done;j++){
          const {model:m,key}=state();
          if(!key||steps.includes(key))throw Error('stalled on '+key);
          steps.push(key);
          if(k===0||k===7){
            visit();
            if(g.route||g.mode!=='car')throw Error('navigation failed '+key);
          }
          if(key==='reg'){act(0);act(0);}
          else if(key==='short'){for(let i=1;i<m.short;i++)act(1);act(0);}
          else if(key==='bus'){for(const i of [0,0,0,1,0,1,0,0])act(i);}
          else if(key==='pll'){for(let i=0;i<6;i++)act(0);}
          else if(key==='logic'){for(const i of [0,0,0,0,1,1,1])act(i);}
          else if(key==='memory'){
            const a=C.parity(m.cells);
            for(let i=0;i<a.rows.indexOf(1);i++)act(2);
            for(let i=0;i<a.columns.indexOf(1);i++)act(1);
            act(0);
          }else if(key.endsWith('Trace')){
            for(let i=0;i<C.broken.findIndex(o=>o.id===key);i++)act(1);
            act(0);
          }else act(0);
        }
        results.push([k,state().done,state().read.valid,steps.length]);
      }
      return [results,check.snapshot().journal.chip.wins];
    }""")
    print('Circuit',results,flush=True)
    assert all(done and valid and n>0 for i,done,valid,n in results[0]) and results[1]==8,results


def signals(page):
    results=page.evaluate("""()=>{
      check.port('signal');const f=check.field;
      const act=i=>{if(!f.command(i))throw Error('unavailable '+i);};
      const advance=()=>f.tick(.08,{turn:0,fly:0,rise:0,pitch:0,yaw:0},false);
      const chain=['C FB A R','M:3 CMP:2 ADC:3 R','DAC PLL:2 PA:2 L:3 C R','R LNA:2 MIX:2 BIAS:2'];
      const scores=[];
      const first=f.session.state;
      if(first.index!==0)for(let i=0;i<4&&f.session.state.index!==0;i++)act(6);
      for(let n=0;n<4;n++){
        const l=f.session.state;
        if(l.index!==n)throw Error('wrong chapter '+l.index);
        for(const token of chain[n].split(' ')){
          const [part,setting]=token.split(':');
          for(let j=0;j<15&&l.selected!==part;j++)act(1);
          if(setting)for(let j=0;j<15&&l.values[part]!==+setting;j++)act(2);
          act(0);
        }
        act(5);
        if(!n)for(let j=0;j<4;j++)act(1);
        act(0);act(5);
        act(3);
        for(let j=0;j<350&&!l.end&&l.status==='active';j++)advance();
        for(let j=0;j<220&&l.end&&l.status==='active';j++){
          advance();
          if(l.index!==2||l.open)act(3);
        }
        scores.push([l.index,l.status,l.score,l.read.hint]);
        if(l.status!=='win')break;
        act(0);advance();
      }
      return [scores,check.snapshot().journal.signal?.wins];
    }""")
    print('Signals',results,flush=True)
    assert len(results[0])==4 and all(state=='win' and score>400 for _,state,score,hint in results[0]) and results[1]==4,results


def field(page):
    results=page.evaluate("""()=>{
      check.port('field');
      const {field:f,ground:g}=check;
      const results=[];
      for(const i of [2,3,5,6])f.command(i);
      const {model,shot}=f.session.state;
      for(let i=0;i<4;i++){
        f.command(4);
        for(let j=0;j<1600&&g.cruising;j++)check.move(.07);
        if(i)f.command(1);
        f.command(0);
        const {target,selection,count}=f.session.state;
        results.push([selection,target,count,g.mode,!!g.route]);
      }
      return [results,check.snapshot().journal.field,model.uniform,shot.path.length];
    }""")
    print('Field',results,flush=True)
    assert results[0]==[[i,(i+1)%4,(i+1)%4,'car',False] for i in range(4)],results
    assert results[1]['wins']==1 and results[2] and results[3]>10,results


def domes(page):
    results=page.evaluate("""()=>{
      check.port('eco');
      const f=check.field;
      const step=n=>{for(let i=0;i<n;i++)f.tick(.08,{turn:0,fly:0},false);};
      const results=[];
      step(181);
      for(let i=0;i<3;i++){
        const a=f.session.state;
        const survival=Object.values(a.web.pops).filter(n=>n>0).length;
        f.command(0);const day=a.web.time;step(6);const paused=day===a.web.time;
        for(const j of [2,3,4,5,0])f.command(j);
        step(8);results.push([day,paused,a.web.time>day,a.temp,a.rain,a.food,survival]);
        f.command(1);step(1);
      }
      return [results,check.snapshot().journal.eco];
    }""")
    print('Ecology',results,flush=True)
    assert all(n>=36 and stop and run and (t,r,h)==(30,70,80) and k==6 for n,stop,run,t,r,h,k in results[0]),results
    assert results[1]['wins']==3,results


if __name__=='__main__':
    with sync_playwright() as api:
        b=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),args=['--enable-unsafe-swiftshader'])
        page=open_scene(b,1060,724)
        page.set_default_timeout(120000)
        page.evaluate("check.jump('ocean')")
        failed=[]
        for test in [circuit,signals,field,domes]:
            try:
                test(page)
                print('PASS',test.__name__,flush=True)
            except Exception as e:
                print('FAIL',test.__name__,str(e)[:500],flush=True)
                failed.append(test.__name__)
        b.close()
        assert not failed and not errors,(failed,errors)
