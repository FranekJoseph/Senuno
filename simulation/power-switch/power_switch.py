"""Power switch: soft start and a quick off/on, simulated with ngspice.

Q1 is a 100 V N-channel MOSFET in the + line. Two photovoltaic drivers (U1, U2) charge its gate without a supply on the
source side. C1 from drain to node X sets the voltage ramp, so 5 mF on the bus charges slowly. D1 lets the rising gate
charge C1. Q3 discharges C1 when the switch opens; without it, a quick off/on starts with C1 still charged, the ramp is
lost and Q1 heats up.

This script uses simple models fitted to the data sheets. The same circuit was also run with the SPICE models of the
semiconductor makers. Those models are not part of this repository; the resulting waveforms are in data/.

Run: python power_switch.py       (needs the ngspice library that ships with KiCad 10, see ../spice.py)
"""
import csv
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, ".."))
import spice as N  # noqa: E402

V_PACK, C_BUS, R_LOAD = 42.0, 5e-3, 42.0 ** 2 / 25
LIGHT = {"typical": (30e-6, 8.7), "strongest": (45e-6, 8.9), "weakest": (12e-6 * (1 - 0.0056 * 15), 8.1 - 0.034 * 15)}
R_OFF = 65e-6 / (math.log(10) * 200e-12)      # turn-off resistance per driver, from 65 us into 200 pF
FOSTER = [(0.10, 0.4e-3), (0.12, 6e-3), (0.18, 40e-3)]      # junction to case, K/W and s
C_CASE, R_CASE, T_AMB, TJ_MAX = 0.5, 40.0, 40.0, 150.0      # J/K, K/W, deg C, deg C


def netlist(light, on, stop, c2="100n", q3=True):
    isc, voc = LIGHT[light]
    cell = lambda n, a, b: (f"B{n} {a} {b} I = {isc} * V(on) * (1 - exp(min((V({b},{a}) - {voc}) / 0.43, 30)))\n"
                            f"Bo{n} {b} {a} I = (1 - V(on)) * V({b},{a}) / {R_OFF:.6g}")
    return f"""soft-start switch
Vpack pp 0 DC {V_PACK}
Rpack pp pack 60m
Vid pack dr 0
M1 dr gate bus bus QFET
C1 pack x 47n IC={V_PACK}
D1 gate x D4148
R6 x bus 10Meg
{"Q3 bus gate x QPNP" if q3 else "* without Q3"}
R2 gate bus 10Meg
Rleak gate bus 4Meg
C2 gate bus {c2}
Dz3 bus gate DZ15
Von on 0 PWL({on})
{cell("u1", "mid", "gate")}
{cell("u2", "bus", "mid")}
Rmid mid bus 1G
Vcb bus cb 0
Cbus cb 0 {C_BUS}
Rload bus 0 {R_LOAD:.3f}
.model QFET VDMOS(Vto=3.79 Kp=20.5 Rd=0.3m Rs=0.3m Rg=1 Cgs=650p Cgdmax=100p Cgdmin=20p a=0.5 Cjo=2n Is=1e-11 Rb=0.5m)
.model DZ15 D(Is=1e-14 N=1 Rs=5 BV=15 IBV=5m NBV=16)
.model D4148 D(Is=2.52n N=1.752 Rs=0.568 BV=100 IBV=100u Cjo=4p tt=20n)
.model QPNP PNP(Is=1e-14 Bf=150 Vaf=100 Cje=20p Cjc=6p tf=1n)
.options method=gear reltol=1e-4 itl4=100
.tran 10u {stop} 0 20u uic
.end"""


def junction(t, p, t_case):
    """Peak junction temperature for a power curve: three junction-to-case cells on a lumped case."""
    cells, tc, peak = [0.0] * 3, t_case, t_case
    for k in range(1, len(t)):
        dt = t[k] - t[k - 1]
        if dt <= 0:
            continue
        pk = 0.5 * (p[k] + p[k - 1])
        for j, (r, tau) in enumerate(FOSTER):
            e = math.exp(-dt / tau)
            cells[j] = cells[j] * e + pk * r * (1 - e)
        e = math.exp(-dt / (C_CASE * R_CASE))
        tc = tc * e + (T_AMB + pk * R_CASE) * (1 - e)
        peak = max(peak, tc + sum(cells))
    return peak


def soft_start(light):
    v = N.run_netlist(netlist(light, "0 0 1m 0 1.01m 1", 1.2))[1]
    t, vb = v["time"], v["v(bus)"]
    at = lambda x: next(t[k] for k in range(len(t)) if vb[k] >= x * V_PACK)
    p = [max(a - b, 0) * i for a, b, i in zip(v["v(pack)"], vb, v["i(vid)"])]
    return at(0.9) - at(0.1), max(x for x, tt in zip(v["i(vcb)"], t) if tt > 5e-3), junction(t, p, T_AMB)


def quick_off_on(q3, light="strongest", c2="90n", off=0.5):
    on = f"0 0 1m 0 1.01m 1 1 1 1.00001 0 {1 + off} 0 {1 + off + 1e-5} 1"
    v = N.run_netlist(netlist(light, on, 1.6 + off, c2, q3))[1]
    k0 = next(k for k, t in enumerate(v["time"]) if t >= 1 + off)
    t, i = v["time"][k0:], v["i(vid)"][k0:]
    p = [max(a - b, 0) * c for a, b, c in zip(v["v(pack)"][k0:], v["v(bus)"][k0:], i)]
    return max(i), junction(t, p, T_AMB + 5)


def maker_models(name):
    with open(os.path.join(HERE, "data", name), newline="") as f:
        rows = [[float(x) for x in r] for r in list(csv.reader(f))[1:]]
    t, vds, i = zip(*rows)
    return t, i, junction(t, [a * b for a, b in zip(vds, i)], T_AMB + 5)


def main():
    for light in ("typical", "weakest"):
        r, i, tj = soft_start(light)
        print(f"soft start, {light:9s} driver light: 10-90 % in {r:.3f} s, {i:.1f} A into 5 mF, junction {tj:.0f} C")
    for q3 in (False, True):
        i, tj = quick_off_on(q3)
        print(f"off 0.5 s, on again, {'with' if q3 else 'without'} Q3, fitted models: {i:.1f} A, junction {tj:.0f} C")
    from plotstyle import BLUE, GREY, figure, save
    fig, ax = figure()
    for name, c, lab in (("quick_off_on_without_q3.csv", GREY, "without Q3"), ("quick_off_on_with_q3.csv", BLUE, "with Q3")):
        t, i, tj = maker_models(name)
        print(f"off 0.5 s, on again, {lab}, maker models: {max(i):.1f} A, junction {tj:.0f} C (limit {TJ_MAX:.0f} C)")
        ax.plot([x * 1e3 for x in t], i, color=c, lw=2)
        k = max(range(len(i)), key=lambda n: i[n])
        ax.annotate(f"{lab}: {max(i):.0f} A, junction {tj:.0f} °C", (t[k] * 1e3, i[k]), (10, -4 if c == GREY else 8),
                    textcoords="offset points", color=c)
    ax.set(xlabel="Time after switching on again (ms)", ylabel="Current in Q1 (A)", xlim=(0, 100), ylim=(0, 48))
    save(fig, __file__, "quick_off_on.svg")


if __name__ == "__main__":
    main()
