"""Far Beacon. Original 16-bar score. python3 scripts/studies/score.py"""

import numpy as np
from scipy.signal import fftconvolve
import subprocess

rate = 44100
b = 60 / 64
N = int(64 * b * rate)
rng = np.random.default_rng(72)
mix = np.zeros((N, 2))


def note(midi, at, beats, level, piano=False, pan=0):
    dur = beats * b
    t = np.arange(int(rate * (dur + (4 if piano else 2.8)))) / rate
    phase = t * 2 * np.pi * 440 * (2 ** ((midi - 69) / 12))
    if piano:
        env = (1 - np.exp(-170 * t)) * np.exp(-0.94 * t)
        wave = sum(
            np.sin(phase * j * (1 + 0.00014 * j * j))
            * vol
            * np.exp(-t * (j - 1) * 0.84)
            for j, vol in enumerate([0, 1, 0.43, 0.24, 0.14, 0.08])
        )
        wave += 0.016 * np.exp(-70 * t) * rng.normal(size=t.size)
    else:
        env = (
            np.sin(np.clip((t + 0.005) / 1.9, 0, 1) * np.pi * 0.5) ** 1.5
            * np.cos(np.clip((t - dur) / 2.8, 0, 1) * np.pi * 0.5) ** 2
        )
        wave = sum(
            vol * np.sin(phase * j + 0.045 * np.sin(t * 2.7 + j) + rng.uniform(-1, 1))
            for j, vol in [(1, 0.8), (2, 0.26), (3, 0.085), (4, 0.067), (6, 0.014)]
        )
        wave += 0.28 * np.sin(phase * 1.0018)
    data = (level * env * wave)[:, None] * np.sqrt([1 - pan, 1 + pan])
    offset = int(at * b * rate) % N
    first_part = min(N - offset, t.size)
    mix[offset : offset + first_part] += data[:first_part]
    mix[: t.size - first_part] += data[first_part:]


chords = [
    [38, 45, 52, 53, 60],
    [34, 41, 50, 53, 57],
    [41, 48, 55, 57, 64],
    [36, 43, 50, 55, 60],
    [31, 43, 50, 53, 58],
    [34, 41, 48, 53, 62],
    [38, 45, 52, 53, 60],
    [33, 45, 52, 55, 62],
    [34, 41, 50, 53, 60],
    [36, 43, 52, 55, 62],
    [38, 45, 53, 57, 65],
    [41, 48, 55, 60, 64],
    [31, 43, 50, 53, 58],
    [34, 41, 53, 57, 62],
    [36, 43, 50, 55, 60],
    [36, 43, 53, 55, 62],
]
melody = [
    (0, 69),
    (1.5, 72),
    (2.5, 76),
    (5, 74),
    (7, 69),
    (9, 67),
    (10.5, 65),
    (13, 62),
    (15, 64),
    (16, 65),
    (18, 70),
    (20, 69),
    (21.5, 65),
    (23, 60),
    (25, 62),
    (27, 64),
    (28, 67),
    (30.5, 69),
    (32, 77),
    (33.5, 76),
    (34, 72),
    (36.5, 79),
    (38, 76),
    (39, 72),
    (40, 74),
    (42.5, 69),
    (44, 72),
    (46, 67),
    (48, 70),
    (49.5, 69),
    (51, 65),
    (53, 62),
    (55, 65),
    (56.5, 67),
    (59, 64),
    (61.5, 62),
]
for i, chord in enumerate(chords):
    swell = 0.63 + 0.42 * np.sin(i * np.pi / 16) ** 2
    for j, key in enumerate(chord):
        note(
            key,
            4 * i - 0.7,
            3.8,
            [0.34, 0.14, 0.13, 0.115, 0.085][j] * swell,
            pan=(j % 3 - 1) * 0.28,
        )
    if i >= 4 and i < 15:
        for j, k in enumerate([1, 3, 2, 4, 1, 3, 4, 2]):
            note(
                chord[k] + 12,
                i * 4 + j * 0.5,
                1,
                swell * (0.056 if i < 8 else 0.09),
                True,
                0.4 * (-1) ** j,
            )
    if 7 <= i <= 12:
        note(chord[0] - 12, i * 4 - 1, 4, 0.18)
for j, (at, key) in enumerate(melody):
    note(key, at, 2, 0.22 + rng.uniform(-0.03, 0.03), True, 0.17 * np.sin(j))
for c in range(2):
    t = np.arange(6 * rate) / rate
    impulse = rng.normal(size=len(t)) * np.exp(-1.26 * t) * np.minimum(1, t * 16)
    impulse[: int(0.04 * rate)] = 0
    impulse /= np.linalg.norm(impulse)
    wet = fftconvolve(np.mean(mix, axis=1), impulse)
    wet[: len(wet) - N] += wet[N:]
    mix[:, c] += 0.48 * wet[:N]
mix = np.tanh(0.94 * mix / np.max(np.abs(mix))) * 0.88
subprocess.run(
    [
        "ffmpeg",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "f32le",
        "-ar",
        str(rate),
        "-ac",
        "2",
        "-i",
        "-",
        "-b:a",
        "112k",
        "-metadata",
        "title=Far Beacon",
        "studies/assets/beacon.mp3",
    ],
    input=mix.astype("<f4").tobytes(),
    check=True,
)
