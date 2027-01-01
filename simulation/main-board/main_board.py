"""Main board: power-hold timer and bus clamp comparator, simulated with ngspice.

Hold timer: HOLD charges 2200 uF. A 400 mV window comparator (TLV6700) keeps the photo relay on while the capacitor is
above 6.85 V, so the power switch stays closed for a few seconds after the processor stops.
Clamp: an LM2903-type comparator with a TL431 reference switches a brake resistor onto the bus at 45 V.

Run: python main_board.py        (needs the ngspice library that ships with KiCad 10, see ../spice.py)
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import spice as N  # noqa: E402

T_HOLD, T_END = 20.0, 30.0


def hold_netlist(c=1.0, v12=11.6, vit=(0.400, 0.3945), vf=1.2, r12=1.0, r13=1.0, ron=30.0, idd=6e-6, leak=0.0):
    vt, vh = sum(vit) / 2, (vit[0] - vit[1]) / 2
    led_is = 5e-3 / math.exp(vf / (2 * 0.02585))
    return f"""* hold timer
V12 n12 0 {v12}
R1 n12 v12f 33
Iother v12f 0 5m
Vhc hc 0 PWL(0 0 1m 5 {T_HOLD} 5 {T_HOLD + 1e-3} 0)
S4 v12f qh2d hc 0 swq
.model swq sw vt=2.5 vh=0 ron=0.06 roff=1e9
D6 qh2d hold_ch dsch
.model dsch d is=3u n=1.05 rs=0.08
R10 hold_ch rch_mid 200
R11 rch_mid vh 200
C9 vh 0 {2200e-6 * c} IC=0
C10 vh 0 100n IC=0
Ileak vh 0 {leak}
Itlv vh 0 {idd}
R12 vh inb {1.00e6 * r12}
R13 inb 0 {62.0e3 * r13}
R14 vh pma 3.4k
R15 pma pmk 100k
Dled pma dl dled
Vam dl pmk 0
.model dled d is={led_is:.4e} n=2
S3 pmk 0 inb 0 swtlv
.model swtlv sw vt={vt} vh={vh} ron={ron} roff=1e9
.tran 1m {T_END} 0 2m uic
.end"""


def hold_times(v):
    t, i = v["time"], v["i(vam)"]
    on = next(t[k] for k in range(len(t)) if i[k] >= 1e-3)
    off = next(t[k] - T_HOLD for k in range(len(t)) if t[k] > T_HOLD and i[k] < 1e-4)
    return on, off


def clamp_netlist(vref=2.495, vio=0.0, r26=1.0, r27=1.0, r25=1.0, v12=11.6, iib=0.0):
    return f"""* clamp comparator, bus 40 -> 47 -> 40 V
Vb vbus 0 PWL(0 40 2 47 4 40)
R26 vbus cin {200e3 * r26}
R27 cin 0 {11.8e3 * r27}
C19 cin 0 2.2n
R25 cout cin {2.2e6 * r25}
Iib 0 cin {iib}
V12 n12 0 {v12}
R1 n12 v12f 33
Iother v12f 0 5m
Vref vref 0 {vref}
R24 v12f cout 10k
R29 cout cact 68k
R30 cact 0 27k
Bcmp cout 0 I=v(cout)/50*(0.5+0.5*tanh((v(vref)+{vio}-v(cin))*2e4))
.tran 0.2m 4 0 0.2m
.end"""


def clamp_thresholds(v):
    t, vb, vo = v["time"], v["v(vbus)"], v["v(cout)"]
    lvl, out = 0.5 * max(vo), []
    for k in range(1, len(t)):
        if (vo[k - 1] < lvl <= vo[k]) or (vo[k - 1] > lvl >= vo[k]):
            out.append(vb[k - 1] + (lvl - vo[k - 1]) / (vo[k] - vo[k - 1]) * (vb[k] - vb[k - 1]))
    return out[0], out[1]


def main(runs=60):
    _, v = N.run_netlist(hold_netlist())
    on, off = hold_times(v)
    print(f"hold timer, nominal: relay on after {on:.2f} s, release {off:.2f} s after HOLD drops")
    wave = ([v["time"][k] for k in range(0, len(v["time"]), 20)], [v["v(vh)"][k] for k in range(0, len(v["time"]), 20)])
    rnd, rel = random.Random(1), []
    for _ in range(runs):
        u = rnd.uniform
        d = u(-0.01, 0.01)
        p = dict(c=u(0.8, 1.2), v12=u(11.6, 12.6), vit=(u(0.396, 0.404), u(0.387, 0.3955)), vf=u(0.9, 1.4), r12=1 + d,
                 r13=1 + u(-0.01, 0.01), ron=u(10, 50), idd=u(6e-6, 13e-6), leak=u(0, 20e-6))
        rel.append(hold_times(N.run_netlist(hold_netlist(**p))[1])[1])
    rel.sort()
    print(f"hold timer, {runs} random tolerance sets: {rel[0]:.2f} - {rel[-1]:.2f} s, median {rel[len(rel) // 2]:.2f} s")

    a, b = clamp_thresholds(N.run_netlist(clamp_netlist())[1])
    print(f"clamp, nominal: on {a:.2f} V, off {b:.2f} V")
    k26, k27 = 1.001 + 25e-6 * 65, 0.999 - 50e-6 * 65       # divider tolerance and drift, -40..85 C
    hot = clamp_thresholds(N.run_netlist(clamp_netlist(vref=2.541, vio=15e-3, r26=k26, r27=k27, r25=0.99, v12=11.0))[1])
    low = clamp_thresholds(N.run_netlist(clamp_netlist(vref=2.449 - 4e-3, vio=-15e-3, r26=2 - k26, r27=2 - k27, r25=1.01,
                                                       v12=12.6, iib=500e-9))[1])
    print(f"clamp, worst tolerance and temperature (-40..85 C): on between {low[0]:.2f} and {hot[0]:.2f} V")

    from plotstyle import BLUE, GREY, INK, figure, save
    fig, ax = figure()
    ax.plot(wave[0], wave[1], color=BLUE, lw=2)
    ax.axhline(6.85, color=INK, lw=1, ls=(0, (4, 3)))
    ax.text(1.5, 7.1, "relay threshold 6.85 V", color=INK)
    ax.axvspan(T_HOLD, T_HOLD + off, color="#EEF5FF", lw=0)
    ax.text(T_HOLD + off / 2, 1.0, f"{off:.2f} s", ha="center", color=BLUE)
    ax.text(T_HOLD - 0.3, 11.1, "processor stops", ha="right", color=GREY)
    ax.axvline(T_HOLD, color=GREY, lw=1)
    ax.set(xlabel="Time (s)", ylabel="Hold capacitor (V)", xlim=(0, 30), ylim=(0, 12))
    save(fig, __file__, "hold_timer.svg")


if __name__ == "__main__":
    main()
