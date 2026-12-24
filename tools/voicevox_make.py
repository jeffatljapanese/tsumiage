#!/usr/bin/env python3
"""Makes VOICEVOX recordings of the readings in audio/words.txt, skipping readings that already have one.
Voices (VOICES below):
  metan    VOICEVOX:四国めたん (Normal). Files go in audio/v/<reading>.mp3 in this repo; audio/v.txt lists them.
  nemo-f1, nemo-m1, nemo-m2   VOICEVOX Nemo 女声1, 男声1, 男声2. These are too big to keep in the repo, so each batch is
    uploaded to the voices bucket (Cloudflare R2) as <voice>/<reading>.mp3, and audio/<voice>.txt lists what is there.
The app downloads only audio/v.txt and takes it as the list for every voice, so after adding words record the Nemo voices first
and metan last, and add a new voice to audio/voices.json only once it has every reading.
Needs a VOICEVOX engine at http://127.0.0.1:50021 (the Nemo engine for Nemo voices) and ffmpeg. Uploads need the aws
command and R2_BUCKET, R2_ENDPOINT, AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY. Run by .github/workflows/voicevox.yml.
Each reading is sent in katakana so it is read as written (は as ha, not wa).
Usage: voicevox_make.py [max files this run] [voice]"""
import json, os, shutil, subprocess, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

E = 'http://127.0.0.1:50021'
# speaker, style, volume (Nemo voices evened out to about the loudness of 四国めたん), bucket (False: files kept in the repo)
VOICES = {
    'metan': ('四国めたん', 'ノーマル', 1.0, False),
    'nemo-f1': ('女声1', 'ノーマル', 0.95, True),
    'nemo-m1': ('男声1', 'ノーマル', 1.0, True),
    'nemo-m2': ('男声2', 'ノーマル', 1.4, True),
}


def kata(s):
    return ''.join(chr(ord(c) + 0x60) if 'ぁ' <= c <= 'ゖ' else c for c in s)


def call(path, data=None, ctype='application/json'):
    req = urllib.request.Request(E + path, data=data, method='POST' if data is not None or path.startswith(('/audio_query', '/synthesis')) else 'GET')
    if data is not None:
        req.add_header('Content-Type', ctype)
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def wait():
    for _ in range(180):
        try:
            print('engine', call('/version').decode())
            return
        except Exception:
            time.sleep(2)
    sys.exit('VOICEVOX engine did not start')


def speaker_id(speaker, style):
    for sp in json.loads(call('/speakers')):
        if sp['name'] == speaker:
            for st in sp['styles']:
                if st['name'] == style:
                    return st['id']
    sys.exit('voice not found: ' + speaker)


def make(key, sid, vol, out_dir):
    out = f'{out_dir}/{key}.mp3'
    q = json.loads(call(f'/audio_query?speaker={sid}&text=' + urllib.parse.quote(kata(key)), b''))
    q.update(speedScale=0.95, volumeScale=vol, prePhonemeLength=0.05, postPhonemeLength=0.1, outputSamplingRate=24000, outputStereo=False)
    wav = call(f'/synthesis?speaker={sid}', json.dumps(q).encode())
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'pipe:0', '-ac', '1', '-ar', '24000', '-b:a', '40k', out],
                   input=wav, check=True)
    return key


def upload(voice, out_dir):
    """Copies this batch to the bucket. Files are named by reading and never change, so browsers may keep them a year."""
    subprocess.run(['aws', 's3', 'cp', out_dir, f's3://{os.environ["R2_BUCKET"]}/{voice}/', '--recursive', '--only-show-errors',
                    '--endpoint-url', os.environ['R2_ENDPOINT'], '--content-type', 'audio/mpeg',
                    '--cache-control', 'public, max-age=31536000, immutable'], check=True)


def main():
    cap = int(sys.argv[1]) if len(sys.argv) > 1 else 10**9
    voice = sys.argv[2] if len(sys.argv) > 2 else 'metan'
    if voice not in VOICES:
        sys.exit('unknown voice: ' + voice + ' (one of ' + ', '.join(VOICES) + ')')
    speaker, style, vol, bucket = VOICES[voice]
    out_dir = f'work/{voice}' if bucket else 'audio/v'
    list_path = f'audio/{voice}.txt' if bucket else 'audio/v.txt'
    os.makedirs(out_dir, exist_ok=True)
    words = [w for w in open('audio/words.txt', encoding='utf-8').read().split('\n') if w]
    if bucket:
        have = set(open(list_path, encoding='utf-8').read().split('\n')) if os.path.exists(list_path) else set()
        made = lambda w: w in have
    else:
        made = lambda w: os.path.exists(f'audio/v/{w}.mp3')
    todo = [w for w in words if not made(w)][:cap]
    print(voice, len(words), 'readings,', len(todo), 'to make this run')
    ok = []
    if todo:
        wait()
        sid = speaker_id(speaker, style)
        fail = 0
        with ThreadPoolExecutor(4) as ex:
            for f in [ex.submit(make, w, sid, vol, out_dir) for w in todo]:
                try:
                    ok.append(f.result())
                except Exception as e:
                    fail += 1
                    print('failed', e)
                if (len(ok) + fail) % 500 == 0:
                    print(len(ok), 'made', fail, 'failed', flush=True)
        print(len(ok), 'made', fail, 'failed')
        if bucket and ok:
            upload(voice, out_dir)
            have.update(ok)
            shutil.rmtree(out_dir)
    if bucket:
        listed = [w for w in words if w in have]
    else:
        listed = [w for w in words if os.path.exists(f'audio/v/{w}.mp3')]
    with open(list_path, 'w', encoding='utf-8') as fh:
        fh.write('\n'.join(listed) + '\n')
    left = len(words) - len(listed)
    print(len(listed), 'files,', left, 'left')
    with open(os.environ.get('GITHUB_OUTPUT', '/dev/null'), 'a') as fh:
        fh.write(f'left={left}\n')


main()
