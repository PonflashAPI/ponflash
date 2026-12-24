#!/usr/bin/env python3
"""The films' soundtracks, made from scratch: python3 tools/promo/sound.py film|works|use <out.wav>. Each has its own tempo and key."""
import sys, wave
import numpy as np

FILM = sys.argv[1]
SR, L = 44100, {'film': 20.0, 'works': 24.0, 'use': 21.0}[FILM]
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


{'film': film, 'works': works, 'use': use}[FILM]()
out = mix[:n]
fade = int(SR * 0.6)
out[-fade:] *= np.linspace(1, 0, fade)[:, None]
out = np.tanh(out * 1.15)
out /= np.abs(out).max() / 0.89
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((out * 32767).astype('<i2').tobytes())
