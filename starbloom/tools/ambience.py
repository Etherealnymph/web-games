"""Embed edited audio loops for local or portable offline use.
Usage: python tools/ambience.py <source WAV> [path to ffmpeg]
The supplied recording contains 18 s each of river, fields and city.
"""
from pathlib import Path
import json, subprocess, sys, base64, shutil, tempfile
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfiltfilt,resample_poly

game=Path(__file__).resolve().parents[1]
wav=Path(sys.argv[1])
encoder=sys.argv[2] if len(sys.argv)>2 else shutil.which('ffmpeg')
if not encoder:
    try:
        import imageio_ffmpeg
    except ImportError:
        sys.exit('请指定 FFmpeg 可执行文件路径，或安装 imageio-ffmpeg。')
    encoder=imageio_ffmpeg.get_ffmpeg_exe()
rate,a=wavfile.read(wav)
a=a.astype('float64')
if a.ndim==2:a=a.mean(axis=1)
assert len(a)>=rate*53.65
loops={}
for name,l,r,f,cut in [('river',.24,17.75,1.96,49),('grove',21.88,35.79,2.12,132),('urban',36.24,53.65,1.73,65)]:
    source=a[int(l*rate):int(r*rate)]
    y=sosfiltfilt(butter(3,cut,'highpass',fs=rate,output='sos'),source)
    m=int(f*rate)
    t=np.linspace(0,np.pi/2,m)
    # Joining the tail onto the first samples moves the natural continuation
    # of the opening to the new loop point. Decode with the encoder delay tag.
    y=np.hstack((y[m:-m],y[-m:]*np.cos(t)+y[:m]*np.sin(t)))
    y=.94*np.tanh(y/(y.std()*9.65))
    y=resample_poly(y,24000,rate)
    # A seekable output lets FFmpeg write the encoder delay for gapless looping.
    with tempfile.TemporaryDirectory(dir=game) as tmp:
        part=Path(tmp)/(name+'.mp3')
        subprocess.run([encoder,'-loglevel','error','-f','f32le','-ar','24000','-ac','1','-i','pipe:0','-c:a','libmp3lame','-b:a','64k','-map_metadata','-1',str(part)],input=y.astype('<f4').tobytes(),check=True)
        loops[name]=base64.b64encode(part.read_bytes()).decode('ascii')
        decoded=np.frombuffer(subprocess.check_output([encoder,'-loglevel','error','-i',str(part),'-ar','24000','-ac','1','-f','f32le','-']),'<f4')
    db=lambda x:round(20*np.log10(x),2)
    print(name,len(decoded)/24000,'s',db(decoded.std()),'rms',db(abs(decoded).max()),'peak','wrap delta',round(float(abs(decoded[-1]-decoded[0])),4))
path=game/'ambience-data.js'
path.write_text("// Starbloom field ambience · Sound · three edited 24 kHz mono loops.\n'use strict';\nSB.ambience="+json.dumps(loops,separators=(',',':'))+';\n',encoding='utf-8')
