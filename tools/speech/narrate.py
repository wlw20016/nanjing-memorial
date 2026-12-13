"""Render the exhibit text locally using Kokoro-82M-v1.1-zh under Apache 2.0.

Run from tools/speech with Python 3.10, numpy, sherpa-onnx==2.0.4, ffmpeg and node.
Download model.onnx (rename to verified.onnx), voices.bin, lexicon-zh.txt and tokens.txt
to ./kokoro/ from https://huggingface.co/csukuangfj/kokoro-multi-lang-v1_1.
The model card is https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh.
No network service is used by this script.
"""
from pathlib import Path
import json
import os
import subprocess
import sys
import time
import numpy as np
sys.path.insert(0,'local')
import sherpa_onnx as so

FOLDER = Path('../../public/audio')
SAMPLE_RATE = 24000
SPEAKER = 59  # zm_010
SPEED = .965


def engine():
    # Keep the written script intact. Specify sandhi and formal readings in
    # Kokoro's Mandarin phoneme system, including Yale, zhaopian and dates.
    entries = dict(x.strip().split(' ',1) for x in Path('kokoro/lexicon-zh.txt').read_text().splitlines() if ' ' in x.strip())
    entries.update({
        '照片': 'ㄓ ㄠ 4 ㄆ 言 4', '战地': 'ㄓ ㄢ 4 ㄉ ㄧ 4', '一月': 'ㄧ 1 月 4',
        '哪些': 'ㄋ ㄚ 3 ㄒ ㄝ 1', '耶鲁': 'ㄝ 1 ㄌ ㄨ 3', '一幅':'ㄧ 4 ㄈ ㄨ 2',
        '一刻':'ㄧ 2 ㄎ ㄜ 4', '一带':'ㄧ 2 ㄉ ㄞ 4', '一样':'ㄧ 2 阳 4', '一段':'ㄧ 2 ㄉ 万 4',
        '一处':'ㄧ 2 ㄔ ㄨ 4', '一万':'ㄧ 2 万 4', '审理':'ㄕ ㄣ 2 ㄌ ㄧ 3',
        '阻止':'ㄗ ㄨ 2 ㄓ 十 3', '守者':'ㄕ ㄡ 2 ㄓ ㄜ 3',
        '现有史料':'ㄒ 言 4 又 2 ㄕ 十 3 ㄌ 要 4', '行李':'ㄒ 应 2 ㄌ ㄧ 3',
    })
    lexicon=Path(f'kokoro/readings-{os.getpid()}.txt')
    lexicon.write_text(''.join(f'{word} {phonemes}\n' for word,phonemes in entries.items()))
    config = so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(
        kokoro=so.OfflineTtsKokoroModelConfig(model='kokoro/verified.onnx', voices='kokoro/voices.bin',
            lexicon=str(lexicon), tokens='kokoro/tokens.txt'),
        num_threads=3, provider='cpu'))
    tts = so.OfflineTts(config)
    lexicon.unlink()
    return tts


def trim(samples):
    """Keep consonant tails while controlling sentence spacing."""
    data = np.asarray(samples,dtype=np.float32)
    valid = np.where(np.abs(data) > np.max(np.abs(data))*.006)[0]
    trimmed = data[max(0,valid[0]-1080):valid[-1]+1680].copy()
    ramp = np.linspace(0,1,150)
    trimmed[:150] *= ramp
    trimmed[-150:] *= ramp[::-1]
    return trimmed


def render(tts,idx,text):
    start = time.time()
    pieces = [np.zeros(2880)]
    sentences = [s.strip() for s in text.split('。') if s.strip()]
    for i,sentence in enumerate(sentences):
        sentence = sentence.replace('，', '， ').replace('、','、 ')
        for phrase in ['一九三七年','一九三八年','一九四七年','淞沪会战','南京审判战犯军事法庭','南京安全区','谷寿夫案','请看','照片中','进一步','留守的魏特琳','判决书','金陵女子文理学院','纪念墙上的','城门外','福斯特夫妇','耶鲁大学','有人','时间来到']:
            sentence = sentence.replace(phrase,phrase+' ')
        sentence = sentence.replace(' 的 ', '的 ').replace(' ，','，').strip()
        for group in ('南京 审判战犯 军事法庭','法庭 听取 证言','查阅 调查材料 和 收埋记录',
                      '这幅照片 曾 刊登在 日本出版的 战地摄影集 中','镜头 对准了 渡河的 日军',
                      '还要 读 幸存者的 证言','留守者的 日记 和 战后的 调查记录','南京 沦陷',
                      '这里 原本 是 供市民 躲避空袭 的 公共防空设施','许多人 仍在 寻找 可以 暂时藏身的 地方',
                      '画面中 密集的 人群','是 被日军 集中关押 的 中国军人','这张照片 见于 当时的 日本画报',
                      '画面中 每个人 后来的 遭遇', '还需要 更多材料 才能确认'):
            sentence = sentence.replace(group.replace(' ',''),group)
        # The model tends to append a short filler here when given a trailing full stop.
        punctuation = '' if idx == 4 and i == 0 else '。'
        a = tts.generate(sentence+punctuation,sid=SPEAKER,speed=SPEED)
        assert a.sample_rate == SAMPLE_RATE
        part = trim(a.samples)
        assert len(part) > SAMPLE_RATE*len(sentence)*.09
        pieces.append(part)
        pieces.append(np.zeros(9360 if i+1==len(sentences) else 9200))
    pcm = np.concatenate(pieces).astype('<f4')
    path = FOLDER / f'{idx:02d}.mp3'
    subprocess.run(['ffmpeg','-loglevel','error','-f','f32le','-ac','1','-ar','24000','-i','pipe:0',
        '-af','highpass=f=60,loudnorm=I=-18:TP=-2:LRA=7','-c:a','libmp3lame','-b:a','96k',
        '-ar','24000','-ac','1','-y',str(path)],input=pcm.tobytes(),check=True)
    print(path,f'{len(pcm)/SAMPLE_RATE:.2f}s in {time.time()-start:.2f}s',flush=True)


if __name__=='__main__':
    scripts = json.loads(subprocess.check_output(['node','-e',
        "import('../../src/narrations.js').then(({narrations})=>console.log(JSON.stringify(narrations)))"]))
    FOLDER.mkdir(exist_ok=True,parents=True)
    tts=engine()
    for index in list(map(int,sys.argv[1:])) or range(1,len(scripts)+1):
        render(tts,index,scripts[index-1])
