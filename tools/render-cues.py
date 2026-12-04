#!/usr/bin/env python3
"""Render the original Young Guns acoustic-style cue kit as normalized PCM WAV."""
from array import array
from math import exp, pi, sin
from pathlib import Path
from random import Random
import sys
import wave

RATE = 44100
KITS = {
    'brass': ((1, 1, .19), (1.505, .33, .13), (2.02, .42, .085), (2.56, .24, .08), (3.41, .11, .036), (4.17, .06, .024)),
    'wood': ((1, 1, .086), (1.98, .20, .040), (2.91, .10, .019), (3.98, .04, .014)),
    'glass': ((1, 1, .13), (2.01, .32, .082), (2.75, .16, .048), (4.04, .075, .025)),
}
# time, frequency, relative strength, texture
SCORES = {
    'prepare': ((0, 440, .72, 'wood'), (.17, 554.37, 1, 'wood')),
    'work': ((0, 523.25, 1, 'brass'), (.22, 659.25, .56, 'brass')),
    'rest': ((0, 493.88, .95, 'glass'), (.19, 369.99, .79, 'wood')),
    'between': ((0, 493.88, 1, 'wood'), (.18, 392, .85, 'wood'), (.36, 293.66, .8, 'wood')),
    'cool': ((0, 392, .95, 'glass'), (.23, 329.63, .75, 'glass')),
    'done': ((0, 523.25, .78, 'brass'), (.18, 659.25, .90, 'brass'), (.36, 783.99, 1, 'brass')),
    'count3': ((0, 480, 1, 'wood'),),
    'count2': ((0, 560, 1, 'wood'),),
    'count1': ((0, 660, 1, 'wood'),),
}


def strike(target, start, hz, level, texture, rng, count):
    base = round(start * RATE)
    duration = .23 if count else (.66 if texture == 'brass' else .44)
    length = round(duration * RATE)
    modes = [(2*pi*hz*r, a, d) for r, a, d in KITS[texture]]
    low = 0.0
    for i in range(length):
        t = i/RATE
        attack = min(1, t/.003)
        release = min(1, (length-i)/(.031*RATE))
        tone = sum(a*exp(-t/d)*sin(w*t) for w,a,d in modes)
        raw = rng.uniform(-1, 1)
        low += .19*(raw-low)
        tap = .16*(raw-low)*exp(-t/.005)
        target[base+i] += level*attack*release*(tone+tap)


def render(name, notes):
    target = [0.0]*round((notes[-1][0]+.72)*RATE)
    rng = Random(name)
    count = name.startswith('count')
    for start,hz,level,texture in notes:
        strike(target, start, hz, level, texture, rng, count)
    if count:
        target = target[:round(.25*RATE)]
    peak = max(map(abs, target))
    ceiling = .47 if count else (.83 if name in ('work','done') else .69)
    pcm = array('h', (round(x*32767*ceiling/peak) for x in target))
    if sys.byteorder != 'little':
        pcm.byteswap()
    return pcm


if __name__ == '__main__':
    out = Path(__file__).resolve().parents[1]/'audio'
    out.mkdir(exist_ok=True)
    for name,notes in SCORES.items():
        with wave.open(str(out/f'{name}.wav'), 'wb') as fd:
            fd.setparams((1,2,RATE,0,'NONE','not compressed'))
            fd.writeframes(render(name, notes).tobytes())
