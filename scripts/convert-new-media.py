# Run after generating images or downloading videos, so new files match the committed ones:
# JPG -> WebP (quality 85, method 6) and videos -> H.264 CRF 30 (preset slow), the settings of commit ed82cab.
# Only files not yet tracked by git are converted; originals are moved to BACKUP_DIR (outside the repo).
#   .venv\Scripts\python.exe scripts/convert-new-media.py BACKUP_DIR
import os, shutil, subprocess, sys, re
from concurrent.futures import ProcessPoolExecutor
import imageio_ffmpeg
from PIL import Image

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKUP = sys.argv[1]
FF = imageio_ffmpeg.get_ffmpeg_exe()

def tracked(sub):
    out = subprocess.run(['git', 'ls-files', '-z', sub], cwd=REPO, capture_output=True).stdout
    return {p for p in out.decode('utf-8').split('\0') if p}

def duration(path):
    err = subprocess.run([FF, '-i', path], capture_output=True, text=True, encoding='utf-8', errors='replace').stderr
    m = re.search(r'Duration: (\d+):(\d+):([\d.]+)', err)
    return int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3]) if m else None

def image(name):
    src = os.path.join(REPO, 'assets/images/meals', name)
    dst = os.path.splitext(src)[0] + '.webp'
    tmp = dst + '.tmp'
    with Image.open(src) as im:
        im.convert('RGB').save(tmp, 'WEBP', quality=85, method=6)
    with Image.open(tmp) as check:
        check.load()
    os.replace(tmp, dst)
    shutil.move(src, os.path.join(BACKUP, 'images', name))
    return name

def video(name):
    src = os.path.join(REPO, 'assets/videos/meals', name)
    tmp = src + '.tmp.mp4'
    r = subprocess.run([FF, '-y', '-i', src, '-c:v', 'libx264', '-crf', '30', '-preset', 'slow',
                        '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', tmp], capture_output=True)
    a, b = duration(src), duration(tmp) if os.path.exists(tmp) else None
    if r.returncode != 0 or a is None or b is None or abs(a - b) > 0.2:
        if os.path.exists(tmp): os.remove(tmp)
        return f'FAILED {name}'
    shutil.move(src, os.path.join(BACKUP, 'videos', name))
    os.replace(tmp, src)
    return name

if __name__ == '__main__':
    os.makedirs(os.path.join(BACKUP, 'images'), exist_ok=True)
    os.makedirs(os.path.join(BACKUP, 'videos'), exist_ok=True)
    ti, tv = tracked('assets/images/meals'), tracked('assets/videos/meals')
    imgs = [f for f in os.listdir(os.path.join(REPO, 'assets/images/meals'))
            if f.lower().endswith('.jpg') and f'assets/images/meals/{f}' not in ti]
    vids = [f for f in os.listdir(os.path.join(REPO, 'assets/videos/meals'))
            if f.lower().endswith('.mp4') and not f.endswith('.tmp.mp4') and f'assets/videos/meals/{f}' not in tv]
    print(f'{len(imgs)} new images, {len(vids)} new videos', flush=True)
    with ProcessPoolExecutor(4) as pool:
        for i, r in enumerate(pool.map(image, imgs), 1):
            if i % 50 == 0: print('images', i, flush=True)
        failed = []
        for i, r in enumerate(pool.map(video, vids), 1):
            if r.startswith('FAILED'): failed.append(r)
            if i % 10 == 0: print('videos', i, flush=True)
    print('DONE. failed videos:', failed, flush=True)
