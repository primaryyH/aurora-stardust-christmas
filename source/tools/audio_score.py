"""Render the original score and effects for the Christmas film (Python 3 + NumPy)."""
import argparse
import json
import math
import wave
from pathlib import Path

import numpy as np


RATE = 48_000
TAU = 2 * math.pi
DEFAULT_BURSTS = [10, 11.7, 13.65, 15.35, 17.35, 18.25, 19.45]
ROOT = Path(__file__).resolve().parents[1]


def ramp(value):
    value = np.clip(value, 0, 1)
    return value * value * (3 - 2 * value)


def seconds(length):
    return np.arange(round(length * RATE), dtype=np.float64) / RATE


def room(dry, delays, mix):
    # Two early sidewall groups and a decorrelated bank of damped feedback combs.
    result = dry.copy()
    for left, right, gain in ((.023, .036, .14), (.049, .043, .12), (.073, .084, .08)):
        for chan, sec in enumerate((left, right)):
            k = round(sec * RATE)
            result[k:, chan] += gain * dry[:-k, 1 - chan]
    mono = dry[:, 0] * .51 + dry[:, 1] * .49
    smooth = np.convolve(mono, [.10, .18, .24, .22, .16, .10], mode='full')[:len(mono)]
    for chan, taps in enumerate(delays):
        for delay in taps:
            k = round(delay * RATE)
            path = np.zeros(len(dry))
            path[k:] = smooth[:-k]
            for j in range(2 * k, len(dry), k):
                end = min(j + k, len(dry))
                path[j:end] += .74 * path[j-k:end-k]
            result[:, chan] += path * mix / math.sqrt(len(taps))
    return result


class Stem:
    def __init__(self, length, rng):
        self.buf = np.zeros((round(length * RATE), 2), dtype=np.float64)
        self.rng = rng
        self.time_scale = length/25.0

    def put(self, start, mono, gain, pan):
        begin = round(start * self.time_scale * RATE)
        if begin < 0:
            mono = mono[-begin:]
            begin = 0
        n = min(len(mono), len(self.buf) - begin)
        if n <= 0:
            return
        pan = (pan + 1) * math.pi / 4
        self.buf[begin:begin+n, 0] += mono[:n] * gain * math.cos(pan)
        self.buf[begin:begin+n, 1] += mono[:n] * gain * math.sin(pan)

    def key(self, start, midi, strength=.8, pan=0, felt=True):
        f = 440 * 2 ** ((midi - 69) / 12)
        t = seconds(3.0 if felt else 3.5)
        if felt:
            # Three unison strings beat gently as the felt attack dies out.
            voice = np.zeros_like(t)
            for det, level in ((-.0009, .27), (0, .50), (.00115, .23)):
                phase = TAU * f * (1 + det) * t
                for h, amp, damp in ((1, 1, 1.4), (2, .42, 2.3), (3, .16, 3.7),
                                     (4, .10, 4.9), (5, .063, 5.6), (7, .029, 7.5)):
                    voice += level * amp * np.sin(phase * h * (1 + .000025*h*h)) * np.exp(-damp*t)
            voice *= ramp(t/.008) * ramp((t[-1]-t)/.12)
            self.put(start, voice, strength * .19, pan)
        else:
            # A struck bar with short anharmonic modes over a long, clear pitch.
            voice = np.zeros_like(t)
            for ratio, amp, damp in ((1, 1, 1.95), (2.008, .26, 2.9), (3.986, .28, 4.1),
                                     (5.46, .09, 5.8), (7.94, .07, 7.3), (10.16, .022, 9.4)):
                phase = TAU * f * ratio * t
                voice += amp * np.sin(phase + .07*np.sin(phase*.51)*np.exp(-5*t)) * np.exp(-damp*t)
            self.put(start, voice * ramp(t/.004) * ramp((t[-1]-t)/.10), strength * .12, pan)

    def strings(self, start, midi, hold, pan, strength):
        hold *= self.time_scale
        t = seconds(hold + .86)
        envelope = ramp(t/.50) * (1 - ramp((t-hold+.13)/.90))
        f = 440 * 2 ** ((midi-69)/12)
        for direction in (-1, 1):
            phase = TAU * f * (1 + direction*.0009) * t
            phase += .17*np.sin(TAU*(4.1+.12*direction)*t + midi) * ramp(t/.60)
            voice = np.zeros_like(t)
            for harmonic, level in ((1, 1), (2, .34), (3, .18), (4, .078), (5, .05), (7, .035)):
                voice += level * np.sin(harmonic * phase + harmonic*.43) * (1+.05*np.sin(t*(1+.1*harmonic)+midi))
            self.put(start, voice*envelope, strength*.058, np.clip(pan + direction*.28, -1, 1))

    def jingle(self, start, gain, pan):
        t = seconds(.32)
        hit = np.zeros_like(t)
        for _ in range(7):
            f = self.rng.uniform(2900, 7600)
            hit += np.sin(TAU*f*t + self.rng.uniform(0, TAU)) * np.exp(-self.rng.uniform(25, 70)*t)
        self.put(start, hit * ramp(t/.004), gain*.014, pan)


def make_music(duration, rng):
    music = Stem(duration, rng)
    eighth = .465
    start = .15
    # Eight bars in 6/8. A rising A-major motif returns over a suspended dominant.
    harmony = [
        (45,[52,57,61,66]), (42,[54,57,61,64]), (38,[54,57,62,64]), (40,[52,56,59,66]),
        (37,[52,57,61,64]), (38,[50,57,62,66]), (47,[54,57,59,62]), (40,[52,56,59,64]),
    ]
    phrases = [
        [(0,76,.66),(2,73,.54),(3,71,.67),(5,69,.50)],
        [(0,73,.71),(1.5,76,.57),(3,78,.76)],
        [(0,78,.68),(2,76,.53),(3,74,.72),(5,73,.46)],
        [(0,71,.78),(2,73,.55),(3,76,.69)],
        [(0,81,.88),(1.5,80,.59),(3,76,.77),(4.5,73,.60)],
        [(0,78,.84),(2,81,.63),(3,85,.73),(5,83,.52)],
        [(0,83,.77),(1.5,78,.65),(3,74,.67)],
        [(0,76,.76),(2,71,.56),(3,68,.66),(5,71,.48)],
    ]
    for bar, ((bass, chord), phrase) in enumerate(zip(harmony, phrases)):
        when = start + 6 * bar * eighth
        music.key(when, bass, .76, -.07)
        music.key(when + 3*eighth, bass+12, .34, -.17)
        for finger, note in enumerate(chord):
            pan = -.37 + finger*.24
            music.strings(when-.12, note, 2.75, pan, .49 + .10*(bar >= 2))
        for step, index in ((0, 0), (1, 1), (2, 3), (3, 2), (4, 1), (5, 3)):
            music.key(when + step*eighth + rng.uniform(.005, .025), chord[index],
                      (.43 if step in (0, 3) else .28), -.39+.19*index)
        for beat, note, velocity in phrase:
            timing = when + beat*eighth + rng.uniform(0, .018)
            pan = .08 + .012*(note-73)
            music.key(timing, note, velocity*.92, pan, felt=False)
            music.key(timing+.009, note-12, velocity*.49, -.10)
        if bar > 1:
            for beat, velocity in ((1.90, .82), (2.02, .57), (4.95, .59), (5.07, .32)):
                music.jingle(when+beat*eighth, velocity, -.48 if beat < 3 else .48)
    coda = start + 48*eighth
    for i, note in enumerate((45, 52, 57, 61, 64, 69, 81)):
        music.key(coda + i*.028, note, .70-i*.044, -.23 + .075*i)
    music.key(coda+.11, 81, .85, .1, felt=False)
    music.key(coda+.43, 88, .35, -.27, felt=False)
    return room(music.buf, ((.1031, .1423, .1777, .1979), (.1157, .1531, .1831, .2111)), .19)


def band_noise(rng, count, low, high):
    bins = np.fft.rfftfreq(count, 1/RATE)
    response = np.exp(-.5*(np.log((bins+1)/math.sqrt(low*high)) / (math.log(high/low)/3.7))**2)
    spectrum = np.fft.rfft(rng.standard_normal(count)) * response
    noise = np.fft.irfft(spectrum, count)
    return noise / max(1e-6, np.std(noise))


def make_effects(duration, rng, bursts):
    fx = Stem(duration, rng)
    for t0, note in [(0.22, 88), (.38, 95), (.71, 100)]:
        fx.key(t0, note, .75, -.12, felt=False)
    # Airborne crystals and the low, soft friction of unfolding boughs.
    for start, length, low, high, gain in [(0.35,1.73,640,4300,.035),(2,5.8,140,2200,.038),(7,1.98,480,3500,.034)]:
        t = seconds(length)
        for p in (-.64,.64):
            air = band_noise(rng,len(t),low,high) * np.sin(math.pi*t/t[-1])**2
            fx.put(start,air,gain,p)
    for i,note in enumerate((69,73,76,78,81,85,88)):
        fx.key(2.5+i*.79,note,.26+i*.019,.48*math.sin(i*1.47),felt=False)
    for i in range(9):
        t=seconds(.48)
        swoosh=band_noise(rng,len(t),540,3800)*np.sin(math.pi*t/t[-1])**2
        pan=.68*math.cos(i*2.4)
        fx.put(9.05+i*.255,swoosh,.027,pan)
        fx.jingle(9.4+i*.255,.83,pan)
    for i,note in enumerate((81,88,92,97)):
        fx.key(12.46+.032*i,note,1.18/(1+.25*i),-.28+.18*i,felt=False)
    t=seconds(1.7)
    fx.put(12.46,np.sin(TAU*(82*t+14*(1-np.exp(-5*t))))*np.exp(-4*t)*ramp(t/.035),.14,0)
    pans = [-.80, .76, -.64, .85, -.91, .61, -.52]
    for i, event in enumerate(bursts):
        if isinstance(event, dict):
            when = event['time']
            pan = float(np.clip(event.get('x', 0) / 10, -.88, .88))
            gain = float(np.clip(event.get('size', 1.6) / 2.1, .50, 1))
        else:
            when, pan, gain = event, pans[i % len(pans)], 1

        # Airy ignition, soft low body and a sparse stochastic tail.
        t = seconds(1.04)
        f = rng.uniform(68, 103)
        body = np.sin(TAU*(f*t + 6*(1-np.exp(-9*t)))) * np.exp(-11*t)
        cloud = band_noise(rng, len(t), 85, 1100) * np.exp(-6.0*t)
        crack = band_noise(rng, len(t), 800, 3500) * np.exp(-47*t)
        fx.put(when, (body*.65+cloud*.50+crack*.42) * ramp(t/.013), .145*gain, pan)
        for _ in range(10+i%4):
            delay = rng.uniform(.07, .73)
            t = seconds(.09)
            click = band_noise(rng, len(t), 1800, 6200) * np.exp(-rng.uniform(52, 104)*t) * ramp(t/.002)
            fx.put(when+delay, click, .021*gain*(1-delay), np.clip(pan+rng.uniform(-.14, .14), -1, 1))
    return room(fx.buf, ((.0797, .1277, .1511), (.0877, .1373, .1597)), .17)


def write_pcm24(path, values, rng):
    dither = rng.random(values.shape) - rng.random(values.shape)
    quant = np.clip(np.rint(values * 8388607 + dither), -8388608, 8388607).astype('<i4')
    with wave.open(str(path), 'wb') as wav:
        wav.setparams((2, 3, RATE, len(values), 'NONE', 'not compressed'))
        wav.writeframes(quant.view(np.uint8).reshape(-1, 4)[:, :3].copy().tobytes())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--config', type=Path, help='Optional project JSON configuration')
    parser.add_argument('--out', type=Path, default=ROOT/'audio')
    args = parser.parse_args()
    conf = json.loads(args.config.read_text()) if args.config else {}
    audio = conf.get('audio', {})
    duration = float(conf.get('duration', conf.get('video', {}).get('duration', 21)))
    events = conf.get('fireworks', {})
    bursts = (events.get('times', DEFAULT_BURSTS) if isinstance(events, dict) else
              events[:conf.get('fireworkCount', len(events))])
    rng = np.random.default_rng(audio.get('seed', 12252026))
    music = make_music(duration, rng)
    effects = make_effects(duration, rng, bursts)
    # Preserve the two stems' relative levels and reserve room for lossy encoding.
    music *= .61 / max(np.max(np.abs(music)), 1e-6)
    effects *= .25 / max(np.max(np.abs(effects)), 1e-6)
    music *= audio.get('musicGain', 1)
    effects *= audio.get('effectsGain', 1)
    tail = ramp((duration-np.arange(len(music))/RATE)/.33)
    music *= tail[:, None]
    effects *= tail[:, None]
    headroom = min(1, .88/max(1e-6, np.max(np.abs(music+effects))))
    args.out.mkdir(parents=True, exist_ok=True)
    for name, data in (('music', music), ('sfx', effects)):
        write_pcm24(args.out/(name+'.wav'), data*headroom, rng)
        print(f'{name}: {duration:.3f} s, stereo 48000 Hz, {20*np.log10(np.max(np.abs(data*headroom))):.2f} dBFS peak')
    print(f'mixed peak {20*np.log10(np.max(np.abs((music+effects)*headroom))):.2f} dBFS')


if __name__ == '__main__':
    main()
