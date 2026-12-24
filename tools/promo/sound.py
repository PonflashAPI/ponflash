#!/usr/bin/env python3
"""The films' soundtracks, made from scratch: python3 tools/promo/sound.py film|works|use|xmas|yule|year|agent|gift|show <out.wav>. Each has its own tempo and key."""
import sys, wave
import numpy as np

FILM = sys.argv[1]
SR, L = 44100, {'film': 20.0, 'works': 24.0, 'use': 21.0, 'xmas': 56.0, 'yule': 48.0, 'year': 48.0, 'agent': 14.0, 'gift': 24.0, 'show': 39.0}[FILM]
n = int(SR * L)
mix = np.zeros((n + SR * 3, 2))
rng = np.random.default_rng(7)
HITS = [2.5, 6.5, 12, 14, 17]


def put(at, sig, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i < 0:
        sig, i = sig[-i:], 0
    m = min(len(sig), len(mix) - i)
    mix[i:i + m, 0] += sig[:m] * gain * (1 - max(0, pan))
    mix[i:i + m, 1] += sig[:m] * gain * (1 + min(0, pan))


def t_(d):
    return np.arange(int(SR * d)) / SR


def low(x, k):
    c = np.cumsum(np.insert(x, 0, 0))
    y = (c[k:] - c[:-k]) / k
    return np.pad(y, (0, len(x) - len(y)))


def kick():
    t = t_(0.42)
    return np.sin(2 * np.pi * (46 * t + 26 * (1 - np.exp(-t * 26)) / 4.2)) * np.exp(-t * 8.5) + 0.25 * np.exp(-t * 260) * rng.standard_normal(len(t))


def hat(d=0.05):
    t = t_(d)
    x = rng.standard_normal(len(t))
    return (x - low(x, 5)) * np.exp(-t * 70)


def clap():
    t = t_(0.22)
    x = rng.standard_normal(len(t))
    e = sum(np.where(t >= o, np.exp(-(t - o) * 34), 0) for o in (0, 0.011, 0.023))
    return (low(x, 3) - low(x, 22)) * e


def thunder():
    t = t_(2.6)
    x = rng.standard_normal(len(t))
    crack = (x - low(x, 6)) * np.exp(-t * 17)
    body = low(low(x, 160), 90) * 9 * np.exp(-t * 1.7) * (0.7 + 0.3 * np.sin(t * 31))
    boom = np.sin(2 * np.pi * 38 * t) * np.exp(-t * 2.6)
    return 0.55 * crack + body + 0.8 * boom


def riser(d):
    t = t_(d)
    x = rng.standard_normal(len(t))
    k = t / d
    return ((x - low(x, 9)) * 0.5 * k ** 3 + 0.3 * np.sin(2 * np.pi * (180 * t + 500 * t * t / d)) * k ** 3)


def saw(f, d, bright):
    t = t_(d)
    return sum(np.sin(2 * np.pi * f * h * t + h) / h * np.exp(-h * (1.2 - bright)) for h in range(1, 14))


def bell(f, d=0.9):
    t = t_(d)
    return (np.sin(2 * np.pi * f * t) + 0.45 * np.sin(2 * np.pi * f * 2.01 * t) + 0.2 * np.sin(2 * np.pi * f * 3.98 * t)) * np.exp(-t * 6)


def film():
    # typing under the first line
    for i in range(21):
        put(0.35 + i * 1.2 / 21, hat(0.02) + 0.3 * np.sin(2 * np.pi * 1900 * t_(0.02)) * np.exp(-t_(0.02) * 260), 0.16, (i % 3 - 1) * 0.3)
    put(0, np.sin(2 * np.pi * 55 * t_(2.5)) * np.minimum(1, t_(2.5)) * 0.22)

    # groove: E minor, two bars a chord
    roots = [82.41, 65.41, 98.0, 73.42]
    b = 2.5
    i = 0
    while b < 17:
        broken = 11.5 <= b < 12.0 or 13.5 <= b < 14.0
        r = roots[int((b - 2.5) // 2) % 4]
        if not broken:
            if i % 2 == 0:
                put(b, kick(), 0.85)
            if i % 4 == 2:
                put(b, clap(), 0.5)
            put(b, hat(), 0.16, 0.25)
            put(b + 0.125, hat(), 0.1, -0.25)
        d = 0.23
        e = np.minimum(1, t_(d) * 200) * np.exp(-t_(d) * 5)
        put(b, saw(r / 2 if i % 4 else r, d, 0.65) * e, 0.2 if i % 2 else 0.1)
        arp = [1, 1.5, 2, 2.4, 3, 2.4, 2, 1.5][i % 8]
        put(b, bell(r * 2 * arp, 0.4), 0.06, 0.5 if i % 2 else -0.5)
        b += 0.25
        i += 1

    # the five steps, then the profit
    for k, f in enumerate([659.3, 784.0, 987.8, 1174.7, 1318.5]):
        put(8 + k * 0.7, bell(f), 0.2)
    put(10.85, bell(1975.5, 1.4), 0.16)
    put(10.95, bell(2637.0, 1.4), 0.12)

    for h in HITS:
        put(h - 0.9, riser(0.9), 0.32)
        put(h - 0.05, thunder(), 0.55)

    # the plate rings out
    for f, g in ((164.8, .16), (246.9, .12), (329.6, .12), (392.0, .1), (493.9, .08)):
        t = t_(3.4)
        put(17.3, np.sin(2 * np.pi * f * t) * np.exp(-t * 0.9) * np.minimum(1, t * 60), g)
    for f in (2093, 3136, 4186):
        put(17.8, bell(f, 1.6), 0.05)
        put(19.3, bell(f, 0.7), 0.03)


def pluck(f, d=0.5):
    t = t_(d)
    return sum(np.sin(2 * np.pi * f * h * t) / h ** 1.4 * np.exp(-t * (5 + 4 * h)) for h in range(1, 7)) * np.minimum(1, t * 900)


def whoosh(d=0.8):
    t = t_(d)
    x = rng.standard_normal(len(t))
    return (low(x, 4) - low(x, 40)) * np.sin(np.pi * t / d) ** 2


def works():
    """One run, so one motor: 150 bpm, D minor, a rush of air between the stations."""
    s, root = 0.2, [73.42, 73.42, 58.27, 87.31, 65.41, 49.0]
    at, i = 0.8, 0
    while at < 23.2:
        r = root[int(at // 3.2) % 6]
        gap = 19.0 <= at < 19.3
        if not gap:
            if i % 4 == 0 and at > 1.8:
                put(at, kick(), 0.8)
            if i % 8 == 4 and at > 2.6:
                put(at, clap(), 0.38)
            if at > 2.6:
                put(at, hat(0.04), 0.13 if i % 2 else 0.07, 0.3 if i % 4 < 2 else -0.3)
            d = 0.17
            put(at, saw(r * (2 if i % 8 in (3, 6) else 1), d, 0.7) * np.minimum(1, t_(d) * 300) * np.exp(-t_(d) * 9), 0.17)
            put(at, pluck(r * 4 * [1, 1.5, 1.2, 2, 1.5, 2.4, 2, 1.2][i % 8], 0.3), 0.06, 0.5 if i % 2 else -0.5)
        at += s
        i += 1
    for a in (2.6, 6, 9.5, 12.9, 16.1, 20):
        put(a - 0.8, whoosh(), 0.55, -0.3)
        put(a, kick(), 0.5)
    for k in range(6):  # the press
        put(2.6 + 0.62 * k + 0.07, clap(), 0.3)
        put(2.6 + 0.62 * k + 0.07, bell(880 * [1, 1.125, 1.2, 1.335, 1.5, 1.6][k], 0.4), 0.06)
    for k in range(12):  # the scan over the pools
        put(6.5 + k * 0.1, bell(587.3 * 2 ** ([0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19][k] / 12), 0.3), 0.05, k / 6 - 1)
    put(7.7, bell(587.3), 0.12); put(7.85, bell(1174.7), 0.14)
    put(11.25, bell(1174.7), 0.12); put(11.35, bell(1760), 0.12)
    t = t_(0.35)
    put(13.45, np.sign(np.sin(2 * np.pi * 110 * t)) * np.exp(-t * 7), 0.16)  # no
    put(14.4, bell(1174.7), 0.14); put(14.5, bell(1480), 0.14)  # yes
    for k, f in enumerate((587.3, 698.5, 880, 1174.7)):
        put(16.75 + k * 0.65, bell(f, 1.0), 0.24); put(16.75 + k * 0.65, clap(), 0.35)
    put(18.4, riser(0.9), 0.3); put(19.25, thunder(), 0.5)
    for k in range(10):
        put(20.35 + k * 0.05, bell(1760 * [1, 1.2, 1.5, 2][k % 4], 0.5), 0.05, k / 5 - 1)
    put(21.95, (whoosh(0.7) * np.linspace(0.2, 1.6, int(SR * 0.7)))[::1], 0.6)
    for f in (293.7, 440, 587.3, 880):
        put(22.6, bell(f, 1.6), 0.09)


def use():
    """Lighter on its feet: 112 bpm, C major, plucks and clicks, one big stomp."""
    s = 60 / 112 / 2
    chords, at, i = [(130.8, 164.8, 196.0), (110.0, 130.8, 164.8), (87.3, 130.8, 174.6), (98.0, 146.8, 196.0)], 0.15, 0
    while at < 20.4:
        c = chords[(i // 8) % 4]
        hush = 14.0 <= at < 15.4
        if not hush:
            put(at, pluck(c[[0, 2, 1, 2, 0, 1, 2, 1][i % 8]] * (4 if i % 3 else 2), 0.5), 0.17, 0.35 if i % 2 else -0.35)
            if at > 2.3:
                if i % 8 in (0, 3, 4):
                    put(at, kick(), 0.62)
                if i % 4 == 2:
                    put(at, clap(), 0.3)
                put(at + (s * 0.12 if i % 2 else 0), hat(0.04), 0.1, 0.2)
                if i % 8 in (0, 3, 6):
                    d = 0.26
                    put(at, saw(c[0] / 2, d, 0.45) * np.minimum(1, t_(d) * 200) * np.exp(-t_(d) * 6), 0.26)
        at += s
        i += 1
    for a in (2.35, 9.05, 12.9):
        put(a, whoosh(), 0.42)
    for k, a in enumerate((4.7, 8.1, 11.9)):  # taps
        put(a, hat(0.03), 0.5)
        put(a, bell(1046.5 * [1, 1.25, 1.5][k], 0.7), 0.2)
        put(a + 0.1, bell(1046.5 * [1.25, 1.5, 2][k], 0.7), 0.16)
    t = t_(1.3)
    put(14.1, np.sin(2 * np.pi * (220 * t + 170 * t * t)) * (t / 1.3) ** 2, 0.14)
    put(14.5, riser(0.9), 0.28)
    put(15.35, thunder(), 0.6); put(15.4, kick(), 0.9)
    for k in range(26):
        put(15.5 + k * 0.075, bell(1046.5 * 2 ** ([0, 4, 7, 12, 16, 19][k % 6] / 12), 0.4), 0.05, (k % 5 - 2) / 2.5)
    for f in (261.6, 392, 523.3, 659.3, 1046.5):
        put(18.05, bell(f, 1.8), 0.09)


def xmas():
    """Eight scenes of seven seconds: four carols old enough to be everyone's, played on a music box, each in two keys."""
    N = dict(G3=-5, A3=-3, B3=-1, C=0, D=2, E=4, F=5, G=7, A=9, B=11, c=12)
    jingle = 'E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 G1 G1 F1 D1 C3.5'
    halls = 'G1.5 F.5 E1 D1 C1 D1 E1 C1 D.5 E.5 F.5 D.5 E1.5 D.5 C1 B31 C2'
    wish = 'G31 C1 C.5 D.5 C.5 B3.5 A31 A31 A31 D1 D.5 E.5 D.5 C.5 B31 G31 G31 E1 E.5 F.5 E.5 D.5 C1 A31 G3.5 G3.5 A31 D1 B31 C2'
    joy = 'c2 B1.5 A.5 G3 F1 E2 D2 C3 G1 A3 A1 B3 B1 c3'
    import re
    for k, (tune, beat, base) in enumerate([(jingle, .27, 523.3), (halls, .4, 587.3), (jingle, .235, 659.3), (wish, .27, 587.3), (wish, .27, 659.3), (halls, .36, 659.3), (joy, .235, 466.2), (joy, .235, 523.3)]):
        a0 = k * 7.0
        at = a0 + 0.1
        for tok in tune.split():
            m = re.match(r'(G3|A3|B3|[A-Gc])(.+)', tok)
            f, d = base * 2 ** (N[m[1]] / 12), float(m[2]) * beat
            if at + 0.1 < a0 + 6.9:
                left = a0 + 7 - at
                for g, x in ((0.2, bell(f, min(1.1, left))), (0.07, bell(f * 2, min(0.8, left))), (0.12, pluck(f / 2, min(0.6, left)))):
                    put(at, x * np.minimum(1, np.linspace(len(x) / 900, 0, len(x))), g, 0.2 if k % 2 else -0.2)
            at += d
        b, i = a0 + 0.1, 0
        while b < a0 + 6.7:  # sleigh bells and a soft foot
            x = hat(0.09) * 0.7 + sum(np.sin(2 * np.pi * q * t_(0.09)) for q in (5200, 6900, 8300)) * np.exp(-t_(0.09) * 45) * 0.25
            put(b, x, 0.15 if i % 2 == 0 else 0.08, 0.3 if i % 2 else -0.3)
            if i % 4 == 0:
                put(b, kick(), 0.4)
                put(b, pluck(base / 4, 0.5), 0.14)
            b += beat * (1 if beat < .3 else .5)
            i += 1
        h = [2.6, None, 4.1, 3.1, None, 3.3, 3.6, 1.6][k]
        if h:
            put(a0 + h - 0.6, riser(0.6), 0.2)
            put(a0 + h - 0.05, thunder()[:int(SR * 1.8)] * np.linspace(1, 0, int(SR * 1.8)), 0.4)
            for j, f in enumerate((1046.5, 1318.5, 1568, 2093)):
                put(a0 + h + 0.05 + j * 0.06, bell(f, 0.9), 0.07)


S = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def tune(line, beat, start, end, play):
    at = start
    for tok in line.split():
        name, d = tok.split(':')
        d = float(d) * beat
        if name != 'R' and at < end - 0.1:
            k = S[name[0]] + ('#' in name) - ('b' in name) + 12 * (int(name[-1]) - 4)
            play(at, 261.63 * 2 ** (k / 12), min(d, end - at))
        at += d


def ring(x, d):  # cut to length without a click
    return x * np.minimum(1, np.linspace(len(x) / 1500, 0, len(x)))


def piano(at, f, d):
    for det in (0.996, 1.004):  # a parlour upright, a little out of tune
        t = t_(max(0.35, d))
        put(at, ring(sum(np.sin(2 * np.pi * f * det * h * t) / h ** 1.4 for h in range(1, 7)) * np.exp(-t * 5), d), 0.17, (det - 1) * 60)


def square(f, d, duty=0.5):
    t = t_(d)
    return ring(np.where((f * t) % 1 < duty, 1.0, -1.0) * np.exp(-t * 3), d)


def yule():
    """Six shorts of eight seconds, each with its own instrument; every tune is a carol long out of copyright."""
    # 0 silent film: Deck the Halls, far too fast
    halls = 'G5:1.5 F5:.5 E5:1 D5:1 C5:1 D5:1 E5:1 C5:1 D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 C5:1 B4:1 C5:2 '
    tune(halls + halls, 0.225, 0.05, 7.8, piano)
    b, i = 0.05, 0
    while b < 7.3:
        r = (130.8, 196.0, 130.8, 98.0)[(i // 4) % 4]
        (piano(b, r, 0.2) if i % 2 == 0 else [piano(b, r * m, 0.18) for m in (2, 2.52)])
        b += 0.225; i += 1
    put(0, low(rng.standard_normal(SR * 8), 3) * 0.6 * (rng.random(SR * 8) > 0.996), 0.5)
    # 1 the game: We Wish You a Merry Christmas on two square waves
    wish = 'G4:1 C5:1 C5:.5 D5:.5 C5:.5 B4:.5 A4:1 A4:1 A4:1 D5:1 D5:.5 E5:.5 D5:.5 C5:.5 B4:1 G4:1 G4:1 E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:1 A4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2 '
    tune(wish, 0.19, 8.0, 13.2, lambda a, f, d: put(a, square(f * 1.0, d * 0.9, 0.25), 0.13))
    for i in range(27):
        put(8 + i * 0.19, square((130.8, 174.6, 196.0, 164.8)[(i // 6) % 4] * (1 if i % 3 == 0 else 1.5), 0.13), 0.09)
        put(8 + i * 0.19, hat(0.03), 0.1)
    for c in (1.2, 2.3, 3.4):  # jumps, and coins from the two blocks
        t = t_(0.2); put(8 + c - 0.36, np.sign(np.sin(2 * np.pi * (280 * t + 1500 * t * t))) * np.exp(-t * 9), 0.08)
        if c != 2.3:
            put(8 + c, square(1318, 0.07), 0.13); put(8 + c + 0.07, square(1760, 0.4), 0.13)
    for j, f in enumerate((523, 659, 784, 1047, 784, 1047)):
        put(8 + 5.2 + j * 0.09, square(f, 0.16 if j < 5 else 0.5), 0.13)
    for i in range(33):
        put(8 + 5.8 + i / 32 + 0.02, square(880, 0.025), 0.05)
    put(8 + 7.1, square(392, 0.18), 0.1); put(8 + 7.3, square(311, 0.5), 0.1)
    # 2 the jumper: O Tannenbaum, plucked, with needles
    tannen = 'C4:.5 F4:.75 F4:.25 F4:1 G4:.5 A4:.75 A4:.25 A4:1 A4:.5 G4:.5 A4:.5 Bb4:1 E4:1 G4:1 F4:1.5 C5:.5 C5:.5 A4:.5 D5:1.5 C5:.5 C5:.5 Bb4:.5 Bb4:1.5'
    tune(tannen, 0.42, 16.05, 23.8, lambda a, f, d: (put(a, pluck(f * 2, 0.9), 0.3), put(a, pluck(f, 0.9), 0.16), put(a, bell(f * 4, 0.4), 0.03)))
    for i in range(18):
        put(16.05 + i * 0.42, pluck((87.3, 130.8, 110.0)[i % 3], 0.6), 0.22)
    for i in range(38):
        put(16 + i * 0.11, np.sin(2 * np.pi * 3100 * t_(0.02)) * np.exp(-t_(0.02) * 300), 0.07, 0.4 if i % 2 else -0.4)
    for j, f in enumerate((1046, 1397, 1760, 2093)):
        put(20.3 + j * 0.07, bell(f, 1.2), 0.1)
    # 3 the hearth: Silent Night on a music box, over the fire
    silent = 'G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3'
    tune(silent, 0.44, 24.1, 31.8, lambda a, f, d: (put(a, bell(f * 2, 1.6), 0.2), put(a, pluck(f, 1.2), 0.1)))
    for i, f in enumerate((130.8, 130.8, 130.8, 130.8, 98.0, 130.8)):
        put(24.1 + i * 1.32, pluck(f, 1.3), 0.2); put(24.1 + i * 1.32 + 0.44, pluck(f * 1.5, 1.0), 0.12)
    t = t_(8.0)
    put(24, low(low(rng.standard_normal(len(t)), 120), 60) * np.minimum(1, np.minimum(t, 8 - t) * 4) * (1 + 0.4 * np.sin(t * 9)), 2.2)
    for i in range(80):
        c = t_(0.03); put(24 + rng.random() * 7.8, rng.standard_normal(len(c)) * np.exp(-c * 260), 0.05 + 0.22 * rng.random() ** 3, rng.random() - 0.5)
    # 4 the calendar: the four notes of Shchedryk (Leontovych, 1916)
    four = 'Bb5:1 A5:.5 Bb5:.5 G5:1 '
    tune(four * 2, 0.4, 32.1, 35.2, lambda a, f, d: put(a, bell(f, 0.9), 0.17))
    for c in (0.7, 1.7):
        put(32 + c, clap(), 0.2)
    put(34.6, riser(0.7), 0.28); put(35.3, thunder()[:SR * 2] * np.linspace(1, 0, SR * 2), 0.5)
    for i in range(10):
        put(35.35 + i * 0.055, clap(), 0.13, (i % 3 - 1) * 0.4)
    tune(four * 6, 0.21, 35.45, 39.6, lambda a, f, d: (put(a, bell(f, 0.8), 0.2, 0.2), put(a, bell(f / 2, 0.8), 0.12, -0.2)))
    for i in range(19):
        put(35.45 + i * 0.21, kick() if i % 3 == 0 else hat(0.06), 0.45 if i % 3 == 0 else 0.13)
        if i % 3 == 0:
            put(35.45 + i * 0.21, pluck((98.0, 87.3, 77.8, 73.4)[(i // 3) % 4], 0.6), 0.32)
    # 5 karaoke: The Twelve Days of Christmas, cheap keyboard included
    days = 'D4:.5 D4:.5 D4:1 G4:.5 G4:.5 G4:1 F#4:.5 G4:.5 A4:.5 B4:.5 C5:.5 A4:.5 B4:1.5 C5:.5 D5:.5 E5:.5 C5:.5 B4:1 A4:.5 G4:2'
    tune(days, 0.42, 40.5, 46.9, lambda a, f, d: put(a, ring(sum(np.sin(2 * np.pi * f * h * t_(d + 0.05) + 0.3 * np.sin(2 * np.pi * 5.5 * t_(d + 0.05))) / h ** 1.3 for h in (1, 2, 3, 5)) * np.exp(-t_(d + 0.05) * 1.6), d), 0.2))
    for i in range(30):
        a = 40.08 + i * 0.21
        put(a, kick() if i % 4 == 0 else clap() if i % 4 == 2 else hat(0.05), (0.5, 0.12, 0.2, 0.12)[i % 4])
        if i % 2 == 0:
            put(a, pluck((98.0, 98.0, 98.0, 98.0, 98.0, 146.8, 146.8, 98.0, 130.8, 130.8, 98.0, 146.8, 98.0, 98.0, 98.0)[i // 2], 0.4), 0.3)
    for j, f in enumerate((784, 988, 1175, 1568, 1976)):
        put(46.75 + j * 0.06, bell(f, 1.1), 0.16)
    put(46.75, thunder()[:SR] * np.linspace(1, 0, SR), 0.25)
    for k in range(1, 6):  # each short ends on its own
        i = int(k * 8 * SR); m = int(0.12 * SR)
        mix[i - m:i] *= np.linspace(1, 0, m)[:, None]
        mix[i:i + int(.02 * SR)] *= np.linspace(0, 1, int(.02 * SR))[:, None]


def year():
    """Six New Year shorts of eight seconds."""
    auld = 'C4:1 F4:1.5 F4:.5 F4:1 A4:1 G4:1.5 F4:.5 G4:1 A4:1 F4:1.5 F4:.5 A4:1 C5:1 D5:3 D5:1 C5:1.5 A4:.5 A4:1 F4:1 G4:1.5 F4:.5 G4:1 A4:1 F4:1.5 D4:.5 D4:1 C4:1 F4:3'
    # 0 the departures board: flaps, a chime, a late-night vibraphone
    for a, m, g in ((0.0, 14, .5), (2.5, 26, .8), (4.7, 150, 1.0)):
        for i in range(m):
            c = t_(0.025)
            put(a + (i / m) * (0.5 if m < 30 else 1.5) + rng.random() * 0.02, rng.standard_normal(len(c)) * np.exp(-c * 330) + np.sin(2 * np.pi * 900 * c) * np.exp(-c * 300), 0.16 * g, rng.random() - 0.5)
    for j, f in enumerate((784, 659, 523)):
        put(0.25 + j * 0.28, bell(f, 1.3), 0.16)
    tune(auld, 0.36, 1.2, 7.9, lambda a, f, d: (put(a, bell(f, 1.3), 0.13), put(a, pluck(f / 2, 1.0), 0.12)))
    # 1 the notebook: a small plucked tune, pencil, and ticks
    tune('G4:.5 C5:.5 E5:.5 C5:.5 A4:.5 C5:.5 F5:.5 C5:.5 G4:.5 B4:.5 D5:.5 G5:.5 E5:1 G4:.5 G4:.5 ' * 3, 0.36, 8.05, 15.8, lambda a, f, d: (put(a, pluck(f, 0.7), 0.3), put(a + .012, pluck(f * 1.5, 0.5), 0.1)))
    for i in range(11):
        put(8.05 + i * 0.72, pluck((130.8, 174.6, 196.0, 130.8)[i % 4], 0.7), 0.24)
    for a, d in ((0.3, .5), (1.0, .5), (1.75, .3), (2.15, .3), (3.1, .4), (3.5, .4), (3.9, .4), (4.3, .4), (5.6, .7)):
        x = rng.standard_normal(int(SR * d)); put(8 + a, (x - low(x, 4)) * (0.5 + 0.5 * np.sin(np.arange(len(x)) / SR * 90)), 0.05)
    for j in range(4):
        put(8 + 4.8 + j * 0.16, bell((1047, 1319, 1568, 2093)[j], 0.8), 0.12)
    # 2 the installer: Fuer Elise on a sound card
    tune('E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1.5 C4:.5 E4:.5 A4:.5 B4:1.5 E4:.5 G#4:.5 B4:.5 C5:1.5', 0.3, 16.1, 18.55, lambda a, f, d: put(a, square(f, d, 0.5), 0.09))
    put(18.6, square(233, 0.35), 0.2); put(18.6, square(247, 0.35), 0.16)
    for a in (20.05,):
        put(a, hat(0.02), 0.5)
    tune('E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1.5', 0.24, 20.3, 21.9, lambda a, f, d: put(a, square(f, d, 0.5), 0.09))
    for j, f in enumerate((523, 784, 659, 1047, 1319)):
        put(21.9 + j * 0.11, square(f, 1.3, 0.25), 0.09); put(21.9 + j * 0.11, bell(f, 1.6), 0.12)
    # 3 the newspaper: a brass band late for the parade (Ode to Joy)
    for i in range(30):
        c = t_(0.07); put(24 + i * 0.045, rng.standard_normal(len(c)) * np.exp(-c * 50), 0.1 * (1 - i / 40))
    put(25.3, kick(), 0.8); put(25.3, clap(), 0.4)
    ode = 'E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 E4:1.5 D4:.5 D4:2 E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 D4:1.5 C4:.5 C4:2'
    tune(ode, 0.22, 25.3, 31.8, lambda a, f, d: (put(a, ring(saw(f, d, 0.75), d), 0.1), put(a, ring(saw(f * 1.26 if d < .4 else f * 1.5, d, 0.6), d), 0.04)))
    for i in range(29):
        put(25.3 + i * 0.22, ring(saw((130.8, 98.0)[i % 2], 0.18, 0.6), 0.18) if i % 2 == 0 else clap(), 0.16)
    put(30.1, thunder()[:SR] * np.linspace(1, 0, SR), 0.4)
    # 4 the poster: four on the floor
    for i in range(16):
        put(32 + i * 0.5, kick(), 0.8); put(32.25 + i * 0.5, hat(0.08), 0.28)
        if i % 2: put(32 + i * 0.5, clap(), 0.35)
        r = (55.0, 55.0, 65.4, 73.4)[(i // 4) % 4]
        for k in (0.125, 0.25, 0.375):
            put(32 + i * 0.5 + k, ring(saw(r, 0.12, 0.7), 0.12), 0.2)
        for k, m in enumerate((4, 6, 8, 9.51)):
            put(32 + i * 0.5 + k * 0.125, pluck(r * m, 0.3), 0.1, 0.4 if k % 2 else -0.4)
    put(38.4, riser(0.6), 0.25); put(39, thunder()[:SR] * np.linspace(1, 0, SR), 0.35)
    # 5 the fireworks: Auld Lang Syne on bells, and the bangs
    for a in (0.15, 1.2, 2.25, 3.5, 4.5, 4.95, 5.4, 5.85, 6.3):
        t = t_(0.5); put(40 + a - 0.5, np.sin(2 * np.pi * (700 * t + 900 * t * t)) * np.linspace(0, 1, len(t)) ** 2, 0.05)
        put(40 + a, thunder()[:int(SR * 1.4)] * np.linspace(1, 0, int(SR * 1.4)), 0.75 if a == 3.5 else 0.38, rng.random() * 0.8 - 0.4)
        for q in range(14):
            c = t_(0.02); put(40 + a + 0.35 + rng.random() * 0.7, rng.standard_normal(len(c)) * np.exp(-c * 300), 0.08, rng.random() - 0.5)
    tune(auld, 0.3, 43.5, 47.7, lambda a, f, d: (put(a, bell(f * 2, 1.5), 0.2), put(a, bell(f, 1.5), 0.16), put(a, pluck(f / 2, 1.2), 0.18)))
    for k in range(1, 6):
        i = int(k * 8 * SR); m = int(0.12 * SR)
        mix[i - m:i] *= np.linspace(1, 0, m)[:, None]


def agent():
    """The night shift: a clock and a snore, eyes switching on in a rising scale, then the drop."""
    for i in range(8):
        put(i * 0.5, np.sin(2 * np.pi * (1500 if i % 2 else 1900) * t_(0.02)) * np.exp(-t_(0.02) * 260), 0.22, 0.4 if i % 2 else -0.4)
    for a in (0.3, 1.9):
        t = t_(1.2); x = low(rng.standard_normal(len(t)), 30) * 3
        put(a, x * np.sin(np.pi * t / 1.2) ** 2 * (0.6 + 0.4 * np.sin(2 * np.pi * 24 * t)), 0.35)
    put(0, np.sin(2 * np.pi * 55 * t_(8.6)) * np.minimum(1, t_(8.6)) * 0.2)
    put(3.3, bell(1760, 0.8), 0.16)
    scale = [220, 261.6, 329.6, 392, 440, 523.3, 659.3, 784, 880, 1046.5, 1318.5, 1568, 1760, 2093, 2349, 2637, 3136]
    for i, f in enumerate(scale):
        put(4 + i * 0.22, bell(f, 0.7), 0.15, (-1) ** i * 0.5); put(4 + i * 0.22, square(f / 2, 0.05, 0.25), 0.05)
    b = 4.0
    while b < 7.9:
        put(b, kick(), 0.35); b += 0.44
    put(7.3, riser(1.3), 0.5)
    put(8.55, thunder(), 0.8)
    for i in range(22):
        a = 8.6 + i * 0.24
        put(a, kick() if i % 2 == 0 else hat(0.08), 0.8 if i % 2 == 0 else 0.25)
        if i % 4 == 2: put(a, clap(), 0.4)
        r = (55.0, 65.4, 73.4, 82.4)[(i // 4) % 4]
        put(a, ring(saw(r, 0.2, 0.8), 0.2), 0.3)
        for k, m in enumerate((4, 6, 8)): put(a + k * 0.08, pluck(r * m, 0.4), 0.14, 0.4 - k * 0.4)


def gift():
    """Jingle Bells on a music box while the present shakes, then the same tune with a beat; We Wish You a Merry Christmas for the thanks."""
    def box(at, f, d):
        for m, g in ((1, 0.2), (2, 0.07)): put(at, ring(bell(f * m, d + 0.35), d + 0.35), g, 0.2)
        put(at, ring(pluck(f / 2, d + 0.2), d + 0.2), 0.12, -0.2)
    jingle = 'E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 G5:1 G5:1 F5:1 D5:1 C5:4'
    tune('E5:1 E5:1 E5:2 E5:1 E5:1 E5:2', .34, 0.1, 3.0, box)
    put(0.6, riser(2.7), 0.35)
    put(3.35, thunder(), 0.8)
    tune(jingle, .29, 3.45, 12.8, box)
    b, i = 3.45, 0
    while b < 12.5:
        put(b, kick(), 0.7); put(b + .145, hat(0.08), 0.22); put(b + .29, clap(), 0.3); put(b + .435, hat(0.05), 0.16)
        r = (65.4, 65.4, 87.3, 98.0)[i // 2 % 4]
        for k in range(4): put(b + k * .145, ring(saw(r, .12, .7), .12), 0.22)
        b += .58; i += 1
    wish = 'G4:1 C5:1 C5:.5 D5:.5 C5:.5 B4:.5 A4:1 A4:1 A4:1 D5:1 D5:.5 E5:.5 D5:.5 C5:.5 B4:1 G4:1 G4:1 E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:1 A4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2'
    tune(wish, .36, 13.1, 23.7, box)
    b = 13.46
    while b < 23.2:
        put(b, pluck(130.8, .5), 0.14)
        for q in (.36, .72): put(b + q, hat(0.07), 0.12, 0.3)
        b += 1.08
    for a in (14.1, 15.9, 17.7): put(a, whoosh(0.6), 0.3); put(a + .45, bell(1568, 1.0), 0.14)
    put(20.2, riser(0.75), 0.25); put(20.95, thunder()[:int(SR * 1.8)] * np.linspace(1, 0, int(SR * 1.8)), 0.45)
    for a in np.arange(21, 23.2, .54): put(a, kick(), 0.5); put(a + .27, clap(), 0.25)


def show():
    """A savanna at dusk, airport lounge music with a scanner, and a prize fight that is mostly a heartbeat."""
    def marimba(at, f, d):
        put(at, ring(pluck(f, .7), .7), .3, -.15); put(at, ring(np.sin(2 * np.pi * f * 4 * t_(.12)) * np.exp(-t_(.12) * 40), .12), .06, .15)
    # 1. the wild
    t = t_(12.9); env = np.minimum(1, t / 1.2) * np.minimum(1, (12.9 - t) / .8)
    put(0, sum(np.sin(2 * np.pi * f * t + np.sin(t * .7 + k)) for k, f in enumerate((73.4, 110, 146.8, 220))) * env, .07)
    c = t_(.16); chirp = np.sin(2 * np.pi * 4300 * c) * (np.sin(2 * np.pi * 32 * c) > 0) * np.sin(np.pi * c / .16)
    for i in range(24): put(.3 + i * .53 + (i % 3) * .05, chirp, .025, (-1) ** i * .7)
    tune('D4:1 F4:.5 G4:.5 A4:1.5 C5:.5 A4:1 G4:1 F4:.5 G4:.5 D4:2 R:.5 A4:.5 C5:.5 D5:1.5 C5:.5 A4:1', .42, .4, 5.7, marimba)
    for k in range(8): put(2.95 + k * .45, ring(bell(880 * 2 ** ((k % 3) * 4 / 12), .2), .2), .07, .7 - k * .07) if k < 6 else None
    for k in range(10): put(5.9 + k * .27 * (1 - k * .015), kick()[:int(SR * .2)], .2 + k * .025)   # nerves
    for k in range(7): put(7.45 + k * .45, ring(bell(880 * 2 ** ((k % 3) * 4 / 12), .2), .2), .08 - k * .008, .3 - k * .15)
    for a, f in ((10.9, 293.7), (10.95, 370), (11, 440), (11.05, 587.3)): put(a, ring(saw(f, 1.8, .5), 1.8) * np.minimum(1, t_(1.8) * 8), .1); put(a, bell(f * 2, 1.6), .08)
    put(10.9, kick(), .6)
    # 2. the airport
    a0, b = 13.0, .3
    ch = [(220, 261.6, 329.6, 392), (293.7, 349.2, 440, 523.3), (196, 246.9, 293.7, 349.2), (261.6, 329.6, 392, 493.9)]
    for i in range(42):
        at = a0 + .1 + i * b; q = ch[i // 8 % 4]
        if at > a0 + 12.4: break
        if i % 4 in (0, 3): put(at, ring(pluck(q[0] / 2, .5), .5), .32)
        if i % 8 in (1, 4, 6): [put(at, ring(pluck(f, .4), .4), .1, .3) for f in q[1:]]
        put(at, hat(.05), .1 if i % 2 else .05, -.4)
        if i % 8 in (2, 5): put(at, clap()[:3000], .06)
    tune('E5:1.5 D5:.5 C5:1 A4:1 R:1 C5:.5 D5:.5 E5:2 F5:1.5 E5:.5 D5:1 B4:1 R:1 G4:.5 A4:.5 B4:2 C5:1.5 B4:.5 A4:1 E5:1 R:1 D5:.5 C5:.5 D5:2 E5:4', b, a0 + .1, a0 + 12.6, lambda at, f, d: put(at, ring(np.sin(2 * np.pi * f * t_(d) + .004 * f * np.sin(2 * np.pi * 5 * t_(d)) / 5) * np.minimum(1, t_(d) * 40), d), .1, .1))
    g = t_(.09); beep = np.sin(2 * np.pi * 1320 * g) * np.minimum(1, (.09 - g) * 200)
    z = t_(.42); buzz = np.sign(np.sin(2 * np.pi * 110 * z)) * (z < .4) * ((z % .22) < .17)
    for a in (2.7, 5.5, 8.4): put(a0 + a - .2, beep, .16); put(a0 + a + .05, beep, .16)
    for a in (2.7, 5.5): put(a0 + a + .4, buzz, .13); put(a0 + a + 1.25, whoosh(.6), .4)
    for k, f in enumerate((1046.5, 1318.5, 1568, 2093)): put(a0 + 8.8 + k * .08, bell(f, 1.2), .15)
    for k in range(9): put(a0 + 10.1 + k * .1, hat(.07), .13)
    # 3. the fight
    a0 = 26.0
    def ding(at, v=.3):
        for f in (830, 1245, 1990, 2790): put(at, bell(f, 1.8), v * .4)
    put(a0 + .3, thunder(), .5)
    crowd = lambda d: (lambda x: low(x, 14) - low(x, 90))(rng.standard_normal(int(SR * d)))
    put(a0, crowd(2.7) * np.linspace(1, .5, int(SR * 2.7)), .5); ding(a0 + 2.7)
    for k in range(9): put(a0 + .35 + k * .26, kick(), .5); put(a0 + .48 + k * .26, clap(), .2)
    at, gap = a0 + 3.4, .8
    while at < a0 + 8.5:
        put(at, kick(), .75); put(at + .2, kick(), .4); at += gap; gap *= .9
    ding(a0 + 5.6, .2)
    s = t_(2.6); put(a0 + 6, np.sin(2 * np.pi * (300 * s + 130 * s * s)) * (.7 + .3 * np.sin(2 * np.pi * 13 * s)) * (s / 2.6) ** 1.5, .12)
    p = t_(.3); put(a0 + 8.7, rng.standard_normal(len(p)) * np.exp(-p * 40) + np.sin(2 * np.pi * (700 * p - 900 * p * p)) * np.exp(-p * 12), .5)
    ding(a0 + 9.05); put(a0 + 9.2, crowd(3.7) * np.minimum(1, t_(3.7) * 3), .7)
    for a, fs in ((9.5, (392, 493.9, 587.3)), (9.75, (392, 493.9, 587.3)), (10, (523.3, 659.3, 784)), (10.6, (440, 554.4, 659.3)), (10.95, (587.3, 740, 880))):
        for f in fs: put(a0 + a, ring(saw(f, .5 if a < 10.9 else 1.6, .7), .5 if a < 10.9 else 1.6), .13)
        put(a0 + a, kick(), .6)


{'film': film, 'works': works, 'use': use, 'xmas': xmas, 'yule': yule, 'year': year, 'agent': agent, 'gift': gift, 'show': show}[FILM]()
out = mix[:n]
fade = int(SR * 0.6)
out[-fade:] *= np.linspace(1, 0, fade)[:, None]
out = np.tanh(out * 1.15)
out /= np.abs(out).max() / 0.89
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((out * 32767).astype('<i2').tobytes())
