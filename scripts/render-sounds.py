import numpy as np, wave, sys, os
SR = 48000
rng = np.random.default_rng(7)

def env(n, attack, decay):
    t = np.arange(n) / SR
    a = np.clip(t / attack, 0, 1)
    a = a * a * (3 - 2 * a)                 # smoothstep attack, no click
    return a * np.exp(-t / decay)

def bell(freq, length, decay, partials, bright=1.0):
    """Glass/bell voice: inharmonic partials, higher ones die faster."""
    n = int(SR * length)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for ratio, amp in partials:
        d = decay / (ratio ** 0.85)
        out += amp * (bright ** (ratio - 1)) * np.sin(2 * np.pi * freq * ratio * t + rng.uniform(0, 6.28)) * env(n, 0.003, d)
    return out

def place(buf, sig, at):
    i = int(at * SR); buf[i:i + len(sig)] += sig[: len(buf) - i]

def onepole_lp(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR); y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x):
        s = (1 - a) * v + a * s; y[i] = s
    return y

def room(x, seconds=0.9, wet=0.16, tone=5200):
    n = int(SR * seconds)
    ir = rng.standard_normal(n) * np.exp(-np.arange(n) / (SR * seconds / 6.5))
    ir = onepole_lp(ir, tone); ir /= np.abs(ir).sum() ** 0.5 * 40
    m = len(x) + n
    w = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[: len(x)]
    return x * (1 - wet) + w * wet * 6

GLASS = [(1.0, 1.0), (2.0, 0.32), (2.76, 0.22), (4.07, 0.10), (5.40, 0.05)]
SOFT  = [(1.0, 1.0), (2.0, 0.18), (3.0, 0.06)]

def render(name, notes, total, lp, partials, bright):
    buf = np.zeros(int(SR * total))
    for f, at, decay, gain in notes:
        place(buf, gain * bell(f, total - at, decay, partials, bright), at)
    buf = onepole_lp(buf, lp)
    buf = room(buf)
    fade = np.ones_like(buf); k = int(SR * 0.08); fade[-k:] = np.linspace(1, 0, k)
    buf *= fade
    buf *= 10 ** (-5 / 20) / np.max(np.abs(buf))        # peak -5 dBFS
    st = np.stack([buf, np.roll(buf, int(SR * 0.0007))], axis=1)  # subtle width
    pcm = (np.clip(st, -1, 1) * 32767).astype("<i2")
    with wave.open(os.path.join(sys.argv[1], name + ".wav"), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

out = sys.argv[1]
# Success: rising perfect fifth, G6 -> D7, bright glass with a soft tail.
render("success", [(1567.98, 0.00, 0.34, 0.85), (2349.32, 0.075, 0.42, 1.0)], 0.95, 9000, GLASS, 0.9)
# Error: two muted, lower notes falling a minor third (Eb5 -> C5); no harsh buzz.
render("error",   [(622.25, 0.00, 0.16, 1.0), (523.25, 0.11, 0.22, 0.95)], 0.65, 3600, SOFT, 0.7)
print("ok")
