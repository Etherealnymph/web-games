"""Inline the standalone Earth game using only the files loaded by index.html.

Run after synchronizing the model/data bundles. Original modules are left intact.
"""
from base64 import b64encode
from pathlib import Path
import re


game = Path(__file__).resolve().parents[1]
destination = game / '.work' / 'Starbloom-Earth.html'


def read(name):
    return (game / name).read_text(encoding='utf-8-sig')


def data_url(name, mime):
    return 'data:'+mime+';base64,'+b64encode((game / name).read_bytes()).decode('ascii')


def bundle():
    html = read('index.html')
    html = html.replace('art/icon.svg', data_url('art/icon.svg','image/svg+xml'))
    css = read('bloom.css').replace('art/atlas.webp', data_url('art/atlas.webp','image/webp'))
    if '</style' in css.lower():
        raise ValueError('CSS contains a closing style tag')
    html = html.replace('<link rel="stylesheet" href="bloom.css">', '<style>\n'+css+'\n</style>')
    loaded = set()

    def inline_script(name):
        if name in loaded or not re.fullmatch(r'(?:vendor/)?[\w.-]+\.js', name):
            raise ValueError('unexpected script name '+name)
        loaded.add(name)
        source = read(name)
        if re.search(r'</script|<!--', source, re.I):
            raise ValueError('source requires HTML escaping in '+name)
        return '<script data-source="'+name+'">\n'+source+'\n</script>'

    def inline(match):
        source = inline_script(match[1])
        if match[1] == 'campus-data.js':
            # The distribution with separate files loads these on demand.
            for name in ('campus-hust.js', 'campus-zh1z.js'):
                source += '\n' + inline_script(name)
        return source

    html = re.sub(r'<script src="([^"]+)"></script>', inline, html)
    if 'flight.js' not in loaded or re.search(r'<(?:script|img|link) [^>]*(?:href|src)="(?!data:)',html):
        raise ValueError('standalone entry still references a file')
    # Preserve embedded third-party notices in the single-file edition.
    notes = read('README_cn.md').split('### 地理数据和署名',1)[1].split('## 探索同一片星空',1)[0]
    notes = notes.replace('[校园派生数据](campus-data.js)','内嵌校园派生数据（campus-data.js）')
    notes = notes.replace('详见[原作说明](../../web-assets/hust-coaster/NOTICE.md)。','')
    notes += '\nThree.js\n'+read('vendor/LICENSE.txt')
    notes += '\nRailVista\n'+read('vendor/RAIL-TEXTURES.md')
    launch = read('README_cn.md').split('### 从发射场到轨道',1)[1].split('### 走进场景后可以做什么',1)[0]
    notes += '\n'+launch.split('| 文昌发射场 | 近地轨道 |',1)[0]
    if '</script' in notes.lower():
        raise ValueError('attribution contains a closing tag')
    html = html.replace('</body>', '<script type="text/plain" id="credits">'+notes+'</script>\n</body>')
    return html


if __name__=='__main__':
    destination.parent.mkdir(exist_ok=True)
    destination.write_bytes(bundle().encode('utf-8'))
    print(destination, destination.stat().st_size, 'bytes')
