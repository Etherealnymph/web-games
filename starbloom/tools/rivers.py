"""Build the offline water network using the same district envelopes as the game.

Input is the public-domain Natural Earth 1:10m rivers and lake centrelines.
Optional argument is a local copy of ne_10m_rivers_lake_centerlines.geojson.
The output is game geography. Short links to historic districts are navigation canals.
"""
from pathlib import Path
import base64, json, math, subprocess, sys, zlib
from urllib.request import urlopen
from collections import defaultdict

import shapely as sh
from shapely.geometry import LineString, Point, box, shape
from shapely.ops import substring, nearest_points

game=Path(__file__).resolve().parents[1]
url='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_rivers_lake_centerlines.geojson'
data=json.loads(Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else urlopen(url,timeout=60).read())
node="""global.THREE=require('./vendor/three.min.js');global.SB={T:THREE,V:THREE.Vector3,R:()=>()=>.5,clamp:THREE.MathUtils.clamp};global.window=global;for(const f of ['earth-models','districts','mini-data','game-cores','globe-data','campus-data','scroll-data','landmarks','waterfront','geography'])require('./'+f);const G=SB.earthGeo;let out=G.places.map(p=>[p.id,p.name,p.x,p.z,p.rx,p.north,p.south,p.entry,p.city?.style||SB.models.cities[p.profile]?.style||'',p.profile??-1,p.precinct||p.campus||p.kind||p.zone?1:0,p.scroll?Array.from({length:2*p.north+1},(_,j)=>[p.x+SB.models.ink.riverCenter(p.scroll,j-p.north),p.z+j-p.north]):null]);process.stdout.write(JSON.stringify(out));"""
districts=json.loads(subprocess.check_output(['node','-e',node],cwd=game))
# Districts are 72 or more metres apart. Keep the channel in the gap,
# instead of drawing either water or bridge approaches through a building.
obstacles=[box(x-l-46,z-n-46,x+l+46,z+s+46).buffer(4,quad_segs=2) for _,_,x,z,l,n,s,*_ in districts]
region=sh.STRtree(obstacles)
R=6371008.8*math.pi/180
def pt(a,b):return round(a*R,2),round(-b*R,2)
def dry_point(p,skip=-1):
    for i in region.query(p):
        if i!=skip and obstacles[i].contains(p):return nearest_points(p,obstacles[i].boundary)[1]
    return p

def detour(line,skip=-1):
    # Preserve the points shared by tributaries. The same point on two
    # incident arcs moves to the same bank even at a compressed city centre.
    for i in sorted(region.query(line)):
        if i==skip:continue
        area=obstacles[i]
        if not area.intersects(line):continue
        ring=area.exterior
        cut=line.intersection(area)
        parts=list(sh.get_parts(cut))
        spans=[]
        for part in parts:
            if part.length<.1:continue
            a,b=(Point(part.coords[j]) for j in (0,-1))
            start,end=line.project(a),line.project(b)
            if start>end:a,b,start,end=b,a,end,start
            l,r=ring.project(a),ring.project(b)
            if abs(r-l)<ring.length/2:
                path=list(substring(ring,l,r).coords)
            else:
                path=list(substring(ring,max(l,r),ring.length).coords)+list(substring(ring,0,min(l,r)).coords)[1:]
                if l<r:path.reverse()
            spans.append((start,end,path))
        if not spans:continue
        points=[];last=0
        for a,b,path in sorted(spans):
            if a>last+.001:points+=list(substring(line,last,a).coords)
            points+=path;last=b
        if last<line.length-.001:points+=list(substring(line,last,line.length).coords)
        if len(points)<2:return None
        line=LineString(points)
    return line

names={
    'Fen':'汾河','Tuo':'沱江','Jialing':'嘉陵江','Xiang':'湘江','Hui':'汇河','Wei':'渭河','Yongding':'永定河',
    'Fuchun':'富春江','Hudi':'滹沱河','Dong':'东江','Bei':'北江','Yalong':'雅砻江','Hai':'海河',
    'Wu':'乌江','Sanggan':'桑干河','Luan':'滦河','Zuo':'左江','You':'右江','Jing':'泾河','Jiulong':'九龙江',
    'Yangtze':'长江','Yellow':'黄河','Huang':'黄河','Han':'汉江','Yuan':'沅江','Min':'岷江',
    'Jialing':'嘉陵江','Gan':'赣江','Jinsha':'金沙江','Dadu':'大渡河','Tongtian':'通天河','Tuotuo':'沱沱河',
    'Amur':'黑龙江','Ergun':'额尔古纳河','Sungari':'松花江','Hailar':'海拉尔河','Xiliao':'西辽河',
    'Liao':'辽河','Xar Moron':'西拉木伦河','Irtysh':'额尔齐斯河','Xun':'浔江','Xi':'西江',
    'Nanpan':'南盘江','Hongshui':'红水河','Red':'红河','Mekong':'澜沧江 · 湄公河','Nu':'怒江',
    'Salween':'萨尔温江','Brahmaputra':'雅鲁藏布江','Indus':'印度河','Ganges':'恒河','Nile':'尼罗河',
    'White Nile':'白尼罗河','Blue Nile':'青尼罗河','Congo':'刚果河','Niger':'尼日尔河',
    'Amazonas':'亚马孙河','Mississippi':'密西西比河','Missouri':'密苏里河','Ohio':'俄亥俄河',
    'Colorado':'科罗拉多河','Columbia':'哥伦比亚河','Rio Grande':'格兰德河','Yukon':'育空河',
    'St. Lawrence':'圣劳伦斯河','Thames':'泰晤士河','Seine':'塞纳河','Rhine':'莱茵河',
    'Danube':'多瑙河','Volga':'伏尔加河','Don':'顿河','Yenisey':'叶尼塞河','Ob':'鄂毕河',
    'Lena':'勒拿河','Murray':'墨累河','Paraná':'巴拉那河','Orinoco':'奥里诺科河',
    'Tigris':'底格里斯河','Euphrates':'幼发拉底河','Tocantins':'托坎廷斯河','Mackenzie':'麦肯齐河',
    'Zambezi':'赞比西河','Narmada':'纳尔默达河','Angara':'安加拉河','Ural':'乌拉尔河',
    'Dnieper':'第聂伯河','Ayeyarwady':'伊洛瓦底江','Kama':'卡马河','Indigirka':'因迪吉尔卡河',
    'Nizhnyaya Tunguska':'下通古斯河','Uele':'韦莱河','Orange':'奥兰治河',
}
groups=defaultdict(list)
def register(name,rank,coords,alias='',skip=-1):
    if isinstance(coords,LineString):line=coords
    else:line=LineString(coords)
    line=detour(line,skip)
    if line and line.length>1:
        groups[name,rank,alias].append(line)

creek=None
for f in data['features']:
    p=f['properties'];en=p.get('name_en') or p.get('name') or ''
    name=names.get(en,en or '支流')
    if p['name']=='Jinsha':name='金沙江'
    if p['name']=='Yarlung':name='雅鲁藏布江'
    alias=en+' '+(p['name'] or '')+(' 亚马逊河' if name=='亚马孙河' else '')
    for part in sh.get_parts(shape(f['geometry'])):
        if part.is_empty or part.length<.001:continue
        x,y=part.centroid.coords[0]
        # The generalized Suzhou Creek reach continues through the lower
        # Huangpu and duplicates both surveyed fairways in Shanghai.
        if name=='支流' and part.length>1 and part.distance(Point(121.49,31.245))<.004:
            creek=substring(part,0,part.project(Point(121.44287,31.25190))).simplify(.00065)
            continue
        detail=73<x<136 and 17<y<54
        if not detail and p['scalerank']>6:continue
        coords=part.simplify(.00065 if detail else .012).coords
        register(name,min(6,max(1,int(p['scalerank']))),[pt(x,y) for x,y,*_ in coords],alias)
def nearest_bank(p,lines):
    return nearest_points(p,min(lines,key=p.distance))[1].coords[0]
def bank(name,x,z):
    return nearest_bank(Point(pt(x,z)),[l for (n,_,_),ls in groups.items() if n==name for l in ls])
def reach(name,arr,start=None,end=None,rank=3):
    coords=[pt(*a) for a in arr];a,b=arr[0],arr[-1]
    if start:coords.insert(0,bank(start,*a))
    if end:coords.append(bank(end,*b))
    register(name,rank,coords,'')
# Local centre lines © OpenStreetMap contributors, ODbL 1.0.
# OpenFreeMap / OpenMapTiles, 20261227_080001_pt, waterway (z14).
# Clipped at the urban approaches, reduced to 10–19 m tolerance and
# rounded to 5 decimals. Keep longitude and latitude in the source so
# rebuilding the worldwide graph requires no network access or tile cache.
survey={
    '南河':[
        (104.01856,30.68592),(104.01953,30.68538),(104.02118,30.68539),(104.02211,30.6851),
        (104.02374,30.68357),(104.02486,30.68396),(104.02567,30.68395),(104.02828,30.68214),
        (104.02946,30.68216),(104.03024,30.68187),(104.03021,30.68111),(104.02916,30.68041),
        (104.02898,30.67926),(104.03016,30.67621),(104.02984,30.67478),(104.03003,30.67417),
        (104.03211,30.6715),(104.03272,30.67134),(104.03436,30.67152),(104.03592,30.67002),
        (104.03746,30.66931),(104.03684,30.66818),(104.0368,30.66689),(104.03652,30.66635),
        (104.03495,30.66532),(104.03484,30.66379),(104.03415,30.66305),(104.03422,30.66173),
        (104.03543,30.66026),(104.03715,30.65946),(104.03885,30.65953),(104.04093,30.66025),
        (104.04278,30.65949),(104.04351,30.65602),(104.04481,30.65384),(104.0471,30.65367),
        (104.04952,30.65441),(104.0508,30.65448),(104.05177,30.65407),(104.05394,30.65121),
        (104.05601,30.64964),(104.05916,30.64922),(104.06441,30.6491),(104.07045,30.64817),
        (104.07538,30.64801),(104.08159,30.64484)],
    '府河':[
        (104.0575,30.69461),(104.05742,30.69262),(104.05681,30.69048),(104.05795,30.68893),
        (104.05812,30.68678),(104.05907,30.68549),(104.06325,30.68363),(104.06606,30.68269),
        (104.06796,30.68116),(104.06861,30.68086),(104.07242,30.68024),(104.07445,30.67876),
        (104.07558,30.67854),(104.08019,30.67572),(104.0836,30.67495),(104.08594,30.67299),
        (104.08935,30.67133),(104.0915,30.66925),(104.0941,30.66726),(104.09403,30.66632),
        (104.09366,30.66592),(104.09178,30.66548),(104.09094,30.66505),(104.09047,30.66436),
        (104.08984,30.66315),(104.08978,30.66162),(104.08955,30.66088),(104.0871,30.65767),
        (104.08578,30.65553),(104.08562,30.6537),(104.08531,30.65298),(104.08348,30.65161),
        (104.08266,30.65006),(104.08148,30.64699),(104.08159,30.64484)],
    '锦江':[
        (104.08159,30.64484),(104.0852,30.64368),(104.0863,30.64292),(104.08886,30.63958),
        (104.08981,30.6376),(104.09079,30.63456),(104.09123,30.63381),(104.0918,30.63229),
        (104.09126,30.63013),(104.09079,30.62971),(104.08942,30.62918),(104.08548,30.62918),
        (104.08487,30.62902),(104.08369,30.62818),(104.08289,30.62737),(104.08217,30.62633),
        (104.08201,30.62538),(104.08208,30.6247),(104.08284,30.62242),(104.08327,30.62167),
        (104.08334,30.62102),(104.0823,30.6194),(104.08212,30.61883),(104.08215,30.61792),
        (104.08408,30.61543),(104.08425,30.61448),(104.08419,30.61335),(104.08556,30.61108),
        (104.08589,30.60909),(104.08546,30.60723),(104.08485,30.60554),(104.08431,30.6049),
        (104.08321,30.60436),(104.08107,30.60384),(104.08002,30.60329),(104.07969,30.60297),
        (104.07913,30.602),(104.07927,30.60009)],
    '锦江分汊':[
        (104.09126,30.63013),(104.09075,30.62915),(104.08933,30.62797),(104.08809,30.62554),
        (104.08696,30.62409),(104.08709,30.62268),(104.08668,30.62179),(104.08668,30.62104),
        (104.08786,30.61839),(104.08806,30.61767),(104.08791,30.61729),(104.08737,30.61684),
        (104.08489,30.61575),(104.08447,30.61533)],
    '苏州河':[
        (121.44287,31.2519),(121.44558,31.25294),(121.44605,31.25278),(121.44612,31.2508),
        (121.4459,31.24981),(121.44524,31.24876),(121.44382,31.24731),(121.44363,31.24659),
        (121.44431,31.24583),(121.4488,31.24295),(121.45151,31.24028),(121.45256,31.23992),
        (121.45362,31.24005),(121.45452,31.24049),(121.45634,31.24248),(121.45836,31.24331),
        (121.46049,31.2431),(121.46194,31.24264),(121.46392,31.24134),(121.46476,31.24113),
        (121.4665,31.24139),(121.46923,31.24306),(121.47049,31.24337),(121.4718,31.24335),
        (121.47432,31.2423),(121.47613,31.24215),(121.47733,31.24271),(121.47982,31.24518),
        (121.4809,31.24585),(121.48223,31.24625),(121.4837,31.2461),(121.48741,31.24481),
        (121.4905,31.24421)],
    '黄浦江':[
        (121.46484,31.18651),(121.47329,31.1905),(121.48755,31.19351),(121.49304,31.19638),
        (121.50362,31.2118),(121.50527,31.21481),(121.5059,31.21752),(121.50523,31.22067),
        (121.50325,31.2238),(121.50088,31.22707),(121.49715,31.23048),(121.49134,31.23466),
        (121.48915,31.2375),(121.4887,31.23899),(121.48854,31.24097),(121.48904,31.24261),
        (121.4905,31.24421),(121.49706,31.24723),(121.50294,31.24883),(121.50934,31.24944),
        (121.52597,31.24958),(121.53076,31.25138)],
    '珠江':[
        (113.26904,23.11647),(113.26947,23.11651),(113.27718,23.11441),(113.28574,23.10978),
        (113.29476,23.10766),(113.30414,23.1085),(113.31704,23.11189),(113.33411,23.11189),
        (113.35263,23.10939),(113.35693,23.10947)],
    '珠江支汊':[
        (113.2801,23.11283),(113.28277,23.1131),(113.28317,23.11389),(113.28374,23.11416),
        (113.28711,23.11461),(113.29016,23.11455),(113.29585,23.1156),(113.29834,23.11583),
        (113.31427,23.11505),(113.31525,23.11356),(113.31621,23.11307),(113.31676,23.11182)],
    '漓江':[
        (110.3075,25.3043),(110.30215,25.3016),(110.30052,25.30048),(110.29913,25.29832),
        (110.2988,25.29641),(110.29917,25.29494),(110.30129,25.29199),(110.30129,25.28859),
        (110.30093,25.28694),(110.29822,25.27938),(110.29448,25.27379),(110.29348,25.2708),
        (110.29274,25.26768),(110.29322,25.26479),(110.29411,25.26205),(110.2942,25.26117),
        (110.29368,25.25971),(110.29282,25.25781),(110.29093,25.25627),(110.28884,25.25495),
        (110.28763,25.25343),(110.28767,25.25225),(110.28852,25.25108),(110.29141,25.24924),
        (110.29817,25.24727),(110.30137,25.24528),(110.30295,25.24403),(110.31033,25.23564),
        (110.32183,25.22679),(110.32474,25.22482)],
    '北运河':[
        (116.66162,39.91835),(116.67241,39.9104),(116.67716,39.90763),(116.68214,39.90523),
        (116.68706,39.90206),(116.69483,39.89518),(116.69708,39.89395),(116.70723,39.89054),
        (116.71115,39.88962),(116.71357,39.88937),(116.71875,39.88935)],
    '京杭运河':[
        (120.13021,30.35392),(120.13268,30.34108),(120.1323,30.33495),(120.13488,30.3257),
        (120.13503,30.32234),(120.13396,30.31583),(120.13343,30.30855),(120.13913,30.30227),
        (120.142,30.2983),(120.14504,30.29657),(120.14902,30.29158),(120.15033,30.28942),
        (120.15541,30.28493),(120.15702,30.27804)],
    '朝天门':[
        (106.52839,29.51611),(106.52808,29.52213),(106.52966,29.53459),(106.53007,29.53631),
        (106.53123,29.53864),(106.53348,29.54134),(106.53664,29.54292),(106.53911,29.54342),
        (106.54045,29.54357),(106.54319,29.54329),(106.54998,29.54327),(106.55735,29.54499),
        (106.56781,29.5466),(106.57828,29.54929),(106.5828,29.55183),(106.58431,29.55315),
        (106.58539,29.55464),(106.58682,29.55719),(106.58845,29.56153),(106.58921,29.56569),
        (106.589,29.56831),(106.58648,29.57284),(106.58135,29.57786),(106.57898,29.58107),
        (106.57822,29.58256),(106.5776,29.58465),(106.57732,29.58928),(106.57824,29.60238),
        (106.57989,29.60572),(106.58232,29.60885),(106.58562,29.61167)],
    '嘉陵江':[
        (106.52344,29.55528),(106.52665,29.55543),(106.52915,29.556),(106.53319,29.55802),
        (106.53495,29.55991),(106.53888,29.56766),(106.54064,29.56915),(106.54366,29.57045),
        (106.54661,29.57091),(106.55482,29.57073),(106.55824,29.56963),(106.565,29.56661),
        (106.56831,29.56598),(106.57192,29.566),(106.57747,29.568),(106.58031,29.56955),
        (106.58207,29.57105),(106.5848,29.57467)],
    '武汉':[
        (114.25384,30.50548),(114.26629,30.51881),(114.27481,30.52934),(114.27753,30.53487),
        (114.27931,30.54218),(114.28405,30.55297),(114.2877,30.55885),(114.30008,30.57503),
        (114.31169,30.59285),(114.31674,30.60009)],
    '汉江':[
        (114.23584,30.57329),(114.23771,30.57261),(114.24328,30.56894),(114.24521,30.56781),
        (114.24756,30.56682),(114.25654,30.56577),(114.26019,30.56488),(114.26989,30.56331),
        (114.27294,30.56321),(114.2755,30.56343),(114.27688,30.56396),(114.27964,30.5664),
        (114.28216,30.56735),(114.28356,30.56757),(114.29454,30.56782)],
    '南京':[
        (118.7106,32.08257),(118.71621,32.08859),(118.73429,32.10959),(118.74013,32.11448),
        (118.74877,32.12282),(118.75868,32.1283),(118.77817,32.13561),(118.78418,32.13823)],
    '九江':[
        (115.94971,29.72372),(115.95732,29.72535),(115.98955,29.73834),(116.02904,29.75593),
        (116.0376,29.75917)],
    '宜宾':[
        (104.58984,28.74074),(104.59818,28.74556),(104.60184,28.74748),(104.6045,28.74972),
        (104.60875,28.7545),(104.61075,28.75606),(104.6218,28.76211),(104.62585,28.76453),
        (104.62796,28.76618),(104.63007,28.76833),(104.63252,28.77011),(104.63521,28.77142),
        (104.63955,28.77294),(104.64273,28.77357),(104.64396,28.77363),(104.64713,28.77316),
        (104.64946,28.77194),(104.65196,28.7701),(104.65674,28.7661),(104.65893,28.76465),
        (104.66221,28.76285),(104.66467,28.7622),(104.66694,28.76228),(104.6685,28.7627),
        (104.67055,28.76386),(104.67235,28.76533),(104.67575,28.76766)],
    '岷江':[
        (104.58984,28.78951),(104.59356,28.78409),(104.59818,28.78138),(104.60264,28.77971),
        (104.60703,28.77882),(104.61309,28.77836),(104.61985,28.77877),(104.62301,28.77871),
        (104.62459,28.7784),(104.62642,28.77747),(104.6283,28.77487),(104.63007,28.77328),
        (104.63179,28.77188),(104.6338,28.77079)],
    '兰州':[
        (103.75488,36.08503),(103.76697,36.08496),(103.76817,36.08471),(103.77129,36.08328),
        (103.7774,36.07772),(103.78237,36.07442),(103.78508,36.07307),(103.7941,36.07011),
        (103.80253,36.06527),(103.80443,36.06478),(103.80684,36.06451),(103.81043,36.06458),
        (103.81978,36.06535),(103.83319,36.06492),(103.84277,36.06515)],
    '济南':[
        (116.89453,36.74464),(116.91426,36.74338),(116.91565,36.74297),(116.91809,36.74135),
        (116.9261,36.73762),(116.92983,36.73642),(116.93163,36.73633),(116.93347,36.73684),
        (116.93445,36.73762),(116.93945,36.74345),(116.94048,36.74421),(116.9432,36.745),
        (116.94574,36.74495),(116.94777,36.74355),(116.95051,36.74103),(116.95352,36.73773),
        (116.95743,36.73503),(116.96045,36.73209)],
}


def replace_reach(name,local,rank,pad,tributary=None):
    # Cut only reaches of this river, then reconnect their exposed ends to
    # the new centre line. Source tiles can split one river at a port.
    points=[pt(*p) for p in survey[local]]
    if tributary:points.append(bank(tributary,*survey[local][-1]))
    line=LineString(points)
    limit=line.buffer(pad,quad_segs=5)
    tail=[]
    for label,arcs in list(groups.items()):
        if label[0]!=name:continue
        keep=[]
        for arc in arcs:
            if not arc.intersects(limit):
                keep.append(arc)
                continue
            for part in sh.get_parts(arc.difference(limit)):
                if part.length<1:continue
                keep.append(part)
                for end in [part.coords[0],part.coords[-1]]:
                    if limit.boundary.distance(Point(end))<.01:tail.append(end)
        groups[label]=keep
    register(name,rank,line)
    for end in tail:
        target=nearest_points(Point(end),line)[1]
        if target.distance(Point(end))>1:register(name,rank,[end,target.coords[0]])


for key in ['宜宾','朝天门','武汉','九江','南京']:
    replace_reach('长江',key,1,2900)
for key in ['兰州','济南']:
    replace_reach('黄河',key,3,2410)
for stream,rank in [('岷江',5),('汉江',4),('嘉陵江',4)]:
    replace_reach(stream,stream,rank,2300,'长江')

# Connections through the estuaries, plus selected reaches not represented
# in the generalised vector map. The centre lines and city quays use WGS84.
reach('长江',[(120.074,31.9603),(120.52,31.994),(120.81,31.973),(121.19,31.734),(121.54,31.56),(122.07,31.38),(122.53,31.32),(123,31.26)],'长江',rank=1)
reach('岷江',[(103.6,31.51),(103.59,31.01),(103.77,30.65),(103.8,30.35),(103.72,29.54)],end='岷江')
reach('锦江',[(103.95,30.8),(104.036,30.733),*survey['南河'],*survey['锦江'][1:],
             (104.073,30.566),(104.059,30.503),(104.06,30.35),(103.963,30.17),(103.935,30.08)],'岷江','岷江')
reach('府河',survey['府河'],'锦江','锦江')
reach('锦江东支',survey['锦江分汊'],'锦江','锦江',5)
reach('渭河',[(104.12,35.31),(105.73,34.6),(106.5,34.38),(107.18,34.4),(108.8,34.42),(109.79,34.57),(110.21,34.6)],end='黄河')
reach('乌江',[(104.45,26.75),(106.2,27.1),(107.21,27.28),(108.23,28.2),(107.42,29.62)],end='长江')
reach('湘江',[(111.64,25.08),(111.75,26.2),(112.68,26.89),(112.97,27.77),(112.94,28.27),(112.76,28.87),(113,29.35)],end='长江')
reach('京杭大运河',[*survey['北运河'],(116.83,39.35),(117.2,39.13),(116.91,38.4),(116.32,37.42),(115.92,36.58),(116.13,35.85),(116.58,35.33),(117.2,34.48),(118.39,34.28),(119.04,33.5),(119.47,32.4),(119.56,32.09),(120.25,31.56),(120.69,31.32),(120.76,30.78),(120.19,30.52),*survey['京杭运河']])
reach('钱塘江',[(118.33,29.77),(119.09,29.58),(119.72,29.83),(120.12,30.14),(120.64,30.26),(121.37,30.27),(122.98,30.12)])
reach('黄浦江',[(120.88,31.09),(121.17,31.013),(121.29,30.996),(121.43,31.025),(121.47,31.119),
                (121.444,31.162),*survey['黄浦江'],(121.56,31.256),(121.553,31.314),
                (121.513,31.382)],'京杭大运河','长江')
if creek is None:raise ValueError('Missing Suzhou Creek in the Natural Earth extract')
reach('苏州河',[*creek.coords,*survey['苏州河']],'京杭大运河','黄浦江',4)
reach('珠江',[(113.21,23.114),(113.242,23.105),(113.254,23.111),*survey['珠江'],(113.37,23.092),
              (113.473,23.096),(113.53,22.97),(113.62,22.7),(113.78,22.34),(113.86,21.72)],'西江')
reach('珠江前航道北支',survey['珠江支汊'],'珠江','珠江',4)
reach('东江',[(115.91,24.45),(114.7,23.82),(114.42,23.13),(113.6,23.01)],end='珠江')
reach('北江',[(113.56,24.78),(113.36,24.18),(113.04,23.68),(113.16,23.11)],end='珠江')
reach('漓江',[(110.28,25.65),*survey['漓江'],(110.45,25.02),(110.51,24.76),(110.67,24.43),(111.28,23.49)],end='西江')
reach('闽江',[(117.52,26.95),(118.19,26.65),(119.35,26.11),(119.75,26.07),(120.55,26.06)])
reach('雅砻江',[(98.71,33.28),(100.63,31.94),(101.18,30.36),(101.39,28.22),(101.76,26.61)],end='金沙江')
reach('海河',[(116.26,39.63),(116.8,39.36),(117.21,39.13),(117.78,38.94),(118.36,38.78)])
reach('淮河',[(113.45,32.36),(114.45,32.47),(115.45,32.58),(116.75,32.68),(117.44,32.93),(118.66,33.18),(119.18,33.51),(120.81,33.53)])
reach('钱塘运河',[(120.1,30.32),(120.15,30.18)],'京杭大运河','钱塘江')
reach('太湖水道',[(119.65,31.35),(120.01,31.23),(120.6,31.32)],'长江','京杭大运河')
reach('松花江',[(132.55,47.76),(132.5,47.73)],'松花江','黑龙江')

# Each embedded city with real water already has a channel along this axis.
# Continue its ends to open water, avoiding unrelated districts. Ports are
# named separately so a city search still targets its gate first.
raw=[l for lines in groups.values() for l in lines]
river_tree=sh.STRtree(raw)
towns={}
# Keep the shared endpoint beyond both the building buffer (50 m) and the
# offshore navigation buffer (58 m). Otherwise detour() clips the feeder
# away from its own town, leaving two visually adjacent, disconnected arcs.
apron=64
for i,(ident,name,x,z,l,n,s,entry,style,profile,custom,scroll) in enumerate(districts):
    if scroll or ident=='bay':
        key='澄江' if ident=='bay' else name+'水道'
        axis=LineString(scroll or [(x,z-n),(x,z+s)]).simplify(.35)
        a,b=axis.coords[0],axis.coords[-1]
        points=[(a[0],z-n-apron),*axis.coords,(b[0],z+s+apron)]
    elif ident!='zh1z' and style in ('coast','strait','river','water') and not custom:
        center=z-(8 if profile in (1,10) else 54)
        key=name.removesuffix('市')+'水巷'
        points=[(x-l-apron,center),(x-l,center),(x,center),(x+l,center),(x+l+apron,center)]
    else:continue
    towns[key]=ident
    register(key,8,points,ident,skip=i)
    # A short cut from each bank joins the nearest trunk waterway. The outer
    # edge of a town can also meet the sea directly.
    for end in [points[0],points[-1]]:
        p=Point(end)
        target=raw[river_tree.nearest(p)]
        dist=p.distance(target)
        if dist>13500 or dist<1:continue
        finish=nearest_points(p,target)[1]
        link=detour(LineString([p,finish]))
        if link and link.length<14500:groups[key+'引河',7,ident].append(link)
# The coast mask is coarser than the river chart. Extend these two fairways
# out into open water after connecting the towns so their existing canals stay put.
reach('黄河',[(119.036,37.81),(119.19,37.83),(119.41,37.92)],'黄河')
reach('珠江',[(113.86,21.72),(113.68,21.72),(113.65,21.54),(113.64,21.30)],'珠江')
# Rejoin very small discontinuities in source lake centrelines.
all_lines=[];labels=[];keys=[]
for label,ls in groups.items():
    keys.append(label)
    labels.extend([len(keys)-1]*len(ls));all_lines.extend(ls)
# Close hairline seams, e.g. the two Yellow River reaches are seven
# metres apart at a source map boundary. Retain both original centrelines.
index=sh.STRtree(all_lines)
extra=[]
for i,line in enumerate(all_lines):
    if keys[labels[i]][1]>=7:continue
    for k in [0,-1]:
        end=Point(line.coords[k])
        for j in index.query(end,predicate='dwithin',distance=1650):
            if j==i or keys[labels[j]][0]!=keys[labels[i]][0]:continue
            q=nearest_points(end,all_lines[j])[1]
            if end.distance(q)>.8:extra.append((labels[i],LineString([end,q])))
for label,line in extra:all_lines.append(line);labels.append(label)
index=sh.STRtree(all_lines)
network=sh.union_all(all_lines,grid_size=1)
def trace(line):
    a=[]
    for x,z in line.coords:
        p=(int(round(x)),int(round(z)))
        if not a or tuple(a[-2:])!=p:a.extend(p)
    return a
arcs=[]
for part in sh.get_parts(network):
    pts=trace(part)
    if len(pts)<4:continue
    k=labels[index.nearest(part.interpolate(.5,normalized=True))]
    arcs.append([k,*pts])
names=[list(x) for x in keys]
out=game/'rivers-data.js'
head="// Generated by tools/rivers.py. Natural Earth (public domain), OpenStreetMap contributors © ODbL 1.0 (OpenFreeMap / OpenMapTiles), Starbloom canals.\n'use strict';\n"
# Delta encoding keeps the more detailed WGS84 chart small and offline.
buf=bytearray()
def put(n):
    while n>=128:
        buf.append(128|(n&127));n>>=7
    buf.append(n)
for label,*values in arcs:
    put(label);put(len(values))
    prev=[0,0]
    for k,v in enumerate(values):
        delta=v-prev[k%2];prev[k%2]=v
        put((delta<<1)^(delta>>31))
code=base64.b64encode(zlib.compress(buf,9,wbits=-15)).decode('ascii')
out.write_text(head+'SB.channels='+json.dumps([names,code],ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
print(len(names),'sets,',len(arcs),'arcs,',len(towns),'city canals,',out.stat().st_size,'bytes')
