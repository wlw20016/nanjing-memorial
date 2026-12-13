"""Render the memorial's original, simulated siren ambience with NumPy, SciPy and FFmpeg."""

from pathlib import Path
import subprocess

import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.signal import fftconvolve, butter, sosfilt

output = Path(__file__).resolve().parents[1] / "public/audio/air-raid-siren.mp3"
rate = 24000
t = np.arange(rate * 44) / rate
rng = np.random.default_rng(1213)


def layer(offset, stretch, pitch):
    # Two long swells with a quiet interval and a softer second voice.
    time = np.clip((t - offset) / stretch, 0, 44)
    knots = [0, 0.8, 3.9, 7.4, 9, 13, 17.8, 19.4, 24, 27.8, 30, 33, 39, 44]
    contour = [174, 290, 495, 513, 511, 323, 168, 205, 489, 507, 504, 353, 147, 112]
    levels = [0, .22, .82, .98, .88, .42, .055, .12, .69, .87, .77, .35, 0, 0]
    hz = PchipInterpolator(knots, contour)(time) * pitch
    gain = PchipInterpolator(knots, levels)(time)
    hz += np.sin(2.7 * time) + .32 * np.sin(13.2 * time)
    phase = np.cumsum(hz) * (2 * np.pi / rate)
    wave = sum(g * np.sin(h * phase) for h, g in enumerate([0, 1, .42, .24, .12, .09, .05, .04]))
    return wave * gain * (.93 + .07 * np.sin(4.5 * time))


def reflections(dry):
    # A diffuse stereo tail softens the harmonics. Leave both loop boundaries silent.
    delay = np.arange(4 * rate) / rate
    impulse = rng.standard_normal(delay.size) * np.exp(-1.7 * delay)
    impulse[delay < .08] = 0
    impulse /= np.linalg.norm(impulse)
    return fftconvolve(dry, impulse)[:len(dry)]


near = layer(0, 1, 1)
distant = layer(.94, 1.02, .982)
mix = near + .36 * distant
stereo = np.column_stack([mix + .52 * reflections(mix) for _ in range(2)])
stereo = sosfilt(butter(3, 2300, fs=rate, output='sos'), stereo, axis=0)
stereo *= .016 / np.sqrt(np.mean(stereo**2))
subprocess.run(
    ['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(rate), '-ac', '2',
     '-i', 'pipe:0', '-codec:a', 'libmp3lame', '-b:a', '96k', '-metadata',
     'title=线上纪念馆 · 模拟防空警报声', str(output)],
    input=stereo.astype('<f4').tobytes(), check=True,
)
