"""Build a self-contained classic script from the neighbouring games (offline at runtime)."""
import argparse
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

game = Path(__file__).resolve().parents[1]
root = game.parent

def read(path):
    return (root / path).read_text(encoding='utf-8-sig')

def section(src, start, end):
    return src[src.index(start):src.index(end, src.index(start))]

def change(src, old, new):
    assert old in src, old
    return src.replace(old, new)

def mini():
    kit = read('mini-world/js/mesh-kit.js')
    models = read('mini-world/js/landmarks.js')
    models = section(models, '  const ring=', '  function miniature(')
    return """
    const MW={lerp:(a,b,k)=>a+(b-a)*k,rng:SB.R,shade:(c,d)=>new T.Color(c).multiplyScalar(1+d).getHex()};
    """ + kit.replace('window.MW', 'MWLocal').replace('(function ()', '(function (MWLocal)').replace('})();', '})(MW);') + models + """
    Object.assign(MW,{roof,tower,monument,field,skylight,gateTrim,tree});
    """

def ember():
    # Reuse the regional mapping and seeds without shipping the elevation raster.
    program = '''
    const E=require('./campaign');
    require('./regions');require('./elevation');require('./travel');
    process.stdout.write(JSON.stringify(E.campaigns.map(({name,land,landmark,template,seed,architecture,style,hour})=>
      ({name,land,landmark,template,seed,architecture,style,hour}))));
    '''
    cities = "const cities="+subprocess.check_output(['node','-e',program],cwd=root/'emberfall').decode('utf8')+";\n"
    batch = section(read('island-command/models/src/units.js'), '  class Batch {', '  function rotor(')
    batch = section(batch, '  class Batch {', '    // Expose') + '    geo()' + batch.split('    geo()')[1].split('    mesh(')[0] + '}\n'
    city = read('emberfall/cityscape.js')
    models = section(city, '  const palettes=', '  function townTree(') + section(city,'  function gable(', '  function skyline(')
    models = change(models, 'E.pillars', section(read('emberfall/district.js'), 'const pillars=', ';').split('=')[1])
    return cities + batch + models

def tide():
    race = section(read('tide-rush/race.js'), '  const clamp', '  function start(')
    return 'const Tide={};(function(){'+race+'Object.assign(Tide,{damp,clamp,mix,random,course,tracks});})();\n' + '\n'.join(
        read('tide-rush/'+name+'.js') for name in ['shaders','fjords','boats','effects'])

def virworld(tmp):
    # Import only the scenery, cloud rail and its motion controller. Keep
    # standalone player, DOM, audio and WebGL setup out of the Earth bundle.
    assets = root.parent / 'web-assets'
    source = assets / 'virworld'
    motion = (assets/'campus-ride/service.js').read_text(encoding='utf-8-sig')
    (tmp/'motion.js').write_text('const api={};(function(window){\n'+motion+
        '\n})(api);export const TourMotion=api.TourMotion;',encoding='utf-8')
    pending = ['world','scroll-world','scroll-notes','scroll-route']
    seen = set()
    while pending:
        name = pending.pop()
        if name in seen: continue
        seen.add(name)
        src = (source/(name+'.js')).read_text(encoding='utf-8-sig')
        src = re.sub(r"import \* as (T|THREE) from '.*three.module.js';?",r'const \1=window.THREE;',src)
        pending.extend(re.findall(r"""\bfrom\s+['"]\./([^'"]+)\.js['"]""",src))
        if name == 'scroll-route':
            src = "import { TourMotion } from './motion.js';\n"+change(src,'new window.TourMotion','new TourMotion')
        if name == 'scroll-terrain':
            # The standalone backdrop spans 1.2 km. Cut the highway and lower
            # the rim before planting or querying the mesh for cloud-rail clearance.
            src = change(src,'for (let d = 187; d <= 610;', 'for (let d = 187; d <= 207;')
            src = change(src,'let z = -610;', 'let z = -202;')
            src = change(src,'z <= 615;', 'z <= 202;')
            src = change(src,'const h = (heights[j * cols + i] = level(side, d, z))',
                '''const edge=smooth(0,30,Math.min(178-Math.abs(x),165-Math.abs(z)))
        const path=side<0?smooth(4.3,16,Math.abs(z-config.crossing)):1
        const base=level(side,d,z)
        const h=(heights[j*cols+i]=base<0?base:.06+(base-.06)*path*edge)''')
            src = change(src,'const solid = (x, z, rad) =>',
                '''const solid = (x, z, rad) =>
    (!bian&&(Math.abs(x)>173||Math.abs(z)>163||(x<0&&Math.abs(z-config.crossing)<6)))||''')
        if name == 'scroll-life':
            # Allocate instance colours before compiling a zero-count batch.
            # The bundled r160 supports the original Virworld partial uploads.
            # Leave its clearUpdateRanges/addUpdateRange and merged ranges intact.
            src = change(src,'mesh.count=0;', 'mesh.setColorAt(0,new T.Color(0xffffff));mesh.count=0;')
        path = tmp / (name+'.js')
        path.parent.mkdir(exist_ok=True)
        path.write_text(src, encoding='utf-8')

parser = argparse.ArgumentParser()
parser.add_argument('--output',type=Path,default=game/'earth-models.js')
options=parser.parse_args()
with tempfile.TemporaryDirectory() as directory:
    tmp = Path(directory)
    virworld(tmp)
    entry = tmp / 'models.js'
    entry.write_text("""
    import * as town from './world.js';
    import * as ink from './scroll-world.js';
    import { Rail } from './scroll-route.js';
    import {notesByRiver} from './scroll-notes.js';
    const T=THREE,G=T,V=T.Vector3,{sin,cos,PI}=Math;
    """ + mini()+ember()+tide()+"""
    SB.models={MW,Batch,cities,paintCity,facade,landmark,gable,palm,Tide,town,ink,notesByRiver,Rail};
    """, encoding='utf-8')
    subprocess.run([shutil.which('npx'), '--yes', 'esbuild@0.28.2', str(entry), '--bundle',
                    '--minify', '--target=es2021', '--charset=utf8',
                    '--banner:js=// Generated by tools/earth.py from mini-world, emberfall, tide-rush and virworld.',
                    '--outfile='+str(options.output.resolve())],check=True)

# Combat simulation and models are imported by tools/native.cjs.
