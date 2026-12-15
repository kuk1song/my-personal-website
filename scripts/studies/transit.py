"""Transit. Original music in three synchronized movements, 8 bars at 60 bpm."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

hz = 32000
length = 32 * hz
rng = np.random.default_rng(451)
tau = 2*np.pi
destination = Path("renders/transit")
destination.mkdir(exist_ok=True, parents=True)


def pitch(note):
    return 440*2**((note-69)/12)


def filtered(wave, band):
    return sosfilt(butter(2, band, fs=hz, btype="bandpass", output="sos"), wave)


def put(start, wave, pan=0):
    data = wave[:, None]*np.sqrt([1-pan,1+pan])
    i = round(start*hz) % length
    n = min(length-i,len(wave))
    mix[i:i+n] += data[:n]
    mix[:len(wave)-n] += data[n:]


def envelope(t, rise, hold, tail):
    return np.sin(np.minimum(1,t/rise)*np.pi/2)**2*np.cos(np.maximum(0,(t-hold)/tail)*np.pi/2)**2


def strings(note, start, duration, level, reed=False):
    """Slowly moving string choir or open and stopped organ pipes."""
    t = np.arange(round((duration+2.6)*hz))/hz
    env = envelope(t,1.52 if reed else 2.45,duration,2.6)
    for i, cents in enumerate(([-1.3,1.3] if reed else [-8,-3,3,8])):
        p = tau*t*pitch(note)*2**(cents/1200)+rng.uniform(0,tau)
        p += (0.025 if reed else 0.17)*np.sin(t*rng.uniform(18,30)+i)
        p += 0.28*np.sin(t*rng.uniform(1,3)+i)
        v = np.sin(p)+0.26*np.sin(2*p)+0.113*np.sin(3*p)
        if reed:
            v += 0.55*np.sin(0.5*p)+0.09*np.sin(4*p)
        else:
            swell = np.sin(0.44*t+i)*0.45+0.56
            v += swell*(0.092*np.sin(4*p)+0.048*np.sin(6*p)+0.034*np.sin(9*p))
        put(start+rng.uniform(-0.2,0.2),v*env*level*(0.48 if reed else 0.32),(-1)**i*0.68)


def hammer(note, start, level, pan, glass=False):
    t = np.arange(7*hz)/hz
    p = pitch(note)*tau*t
    wave = np.zeros_like(p)
    ratios = [(1,1),(2.01,0.17),(2.723,0.115),(4.18,0.06)] if glass else [
        (1,1),(2.0002,0.48),(3.0018,0.31),(4.013,0.13),(5.021,0.07),(7.05,0.025)]
    for j,(k,gain) in enumerate(ratios):
        env = np.exp(-t*((0.58 if glass else 0.98)+j*0.83))
        wave += gain*env*(np.sin(k*p)+0.52*np.sin(1.0019*k*p+0.22))
    wave += 0.095*filtered(rng.normal(size=len(t)),(160,2200))*np.exp(-45*t)
    put(start,wave*level*envelope(t,0.009 if glass else 0.004,5,2),pan)


def space(room):
    """Stereo reflections and a band-limited, diffuse tail. Wrap the tail onto the loop."""
    out = mix.copy()
    t = np.arange(hz*7)/hz
    for ch in range(2):
        ir = filtered(rng.normal(size=len(t)),(170,3150))
        ir *= (1-np.exp(-18*t))*np.exp(-1.06*t)
        ir /= np.sqrt(np.sum(ir**2))
        wet = fftconvolve(mix.mean(axis=1), ir)
        out[:,ch] += room*wet[:length]
        out[:len(wet)-length,ch] += room*wet[length:]
        for j in range(3):
            out[:,ch] += np.roll(mix[:,1-ch],int(hz*(0.375+j*0.5+0.02*ch)))*0.24/(j+1)
    return out


# F major ninth, A minor, C over G, suspended G. All movements share the chord clock.
chords = [
    (29,41,48,57,60,67), (33,45,52,55,60,64), (31,43,48,55,60,64), (31,43,50,57,60,62),
    (29,41,53,57,60,64), (33,45,52,60,64,67), (36,43,52,55,62,64), (31,43,50,57,60,62)]
themes = []
for m, name in enumerate(("limb", "rings", "home")):
    mix = np.zeros((length,2))
    for j,(bass,root,fifth,a,b,c) in enumerate(chords):
        t = 4*j
        for n,amp in zip((bass,root,fifth,a,b,c),(
                (0.51,0.56,0.34,0.34,0.28,0.22),
                (0.55,0.87,0.65,0.55,0.47,0.31),
                (0.34,0.44,0.28,0.21,0.29,0.26))[m]):
            strings(n,t-1.08,3.54,amp,reed=m==1 and n>=41)
        if m==0:
            # Slowly breathing air, with a distant high harmonic.
            strings(c+12,t,3.75,0.064)
            air = np.arange(hz*6)/hz
            put(t-1,filtered(rng.normal(size=len(air)),(380,1650))*0.065*envelope(air,3,3,3),0.38)
        elif m==1:
            # Dotted pulse changes register over the orbit.
            for k,n in enumerate([root,b,c,a,b,fifth,c,b]):
                hammer(n,t+k*0.5,0.19 if k%3 else 0.39,(-1)**k*0.38)
            t0 = np.arange(2*hz)/hz
            put(t,0.57*np.sin(tau*(pitch(bass)*t0-0.8*np.exp(-25*t0)))*np.exp(-3.9*t0)*envelope(t0,0.025,1,1))
        else:
            for k,n in enumerate([root,fifth,a]):
                hammer(n,t+k*0.061,0.36/(0.6*k+1),-0.43)
    melody = [(0.23,76),(1.72,74),(3.01,72),(6,67),(8.24,72),(9.72,76),(12.48,74),
              (15.46,67),(16.21,76),(17.7,79),(19,81),(22.49,76),(24.14,74),(25.71,72),(28.26,67)]
    for j,(t,n) in enumerate(melody):
        if m==0 and j%2==0:
            hammer(n,t,0.24,0.53,True)
        if m==1 and j in [0,4,8,12]:
            hammer(n,t,0.16,0.54,True)
        if m==2:
            hammer(n,t,0.46,0.39)
    out = space((0.55,0.31,0.34)[m])
    out = np.tanh(0.17*out/np.sqrt(np.mean(out**2)))*0.83
    themes.append(out)
    print(name, "peak",round(abs(out).max(),3), "rms",round(np.sqrt(np.mean(out**2)),3))
    np.save(destination / name,out.astype("float32"))


def encode(data, file, bitrate):
    subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(hz),"-ac","2","-i","-",
                    "-codec:a","libmp3lame","-b:a",bitrate,str(file)],input=data.astype("<f4").tobytes(),check=True)


# Render guard samples on both sides of each 32 s loop for lossy codec priming.
encode(np.concatenate([np.pad(t,((hz//8,hz//8),(0,0)),mode="wrap") for t in themes]),
       "studies/flight/transit.mp3","96k")
