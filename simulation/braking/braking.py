"""Braking distance, tipping limit and the stop after a lost CAN bus. Braking is electric only.

Run: python braking.py
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

G = 9.81
M = 191.3                        # kg, vehicle plus rated rider
KT, R = 0.392, 0.100             # N*m/A (assumed hub-motor constant), wheel radius m
CRR = 0.02                       # rolling resistance
H_CG, X_CG, Y_CG = 0.8773, 0.0174, -0.0002      # m, with the rider
WHEELS = {"F": (0.228, 0.0), "L": (-0.012, 0.228), "B": (-0.228, 0.0), "R": (-0.012, -0.228)}
V0 = 10 / 3.6
I_CAP = 23.0                     # A, brake current limit per hub
I_TIMEOUT = 20.0                 # A, the controllers brake alone after 150 ms without a command
A_TARGET, A_VECTOR = 1.6, 1.65   # m/s2, full brake and the limit on brake plus cornering


def stop(v, a, delay):
    return v * delay + v * v / (2 * a)


def decel(i, m=M):
    """Deceleration with brake current i on the three loaded wheels F, L and R, plus rolling resistance."""
    return 3 * i * KT / (R * m) + CRR * G


def current_for(a, m=M):
    return (a - CRR * G) * R * m / (3 * KT)


def tip_limit(theta_deg):
    """Deceleration that lifts a wheel: g * d / h, d from the centre of gravity to the support edge."""
    t = math.radians(theta_deg)
    ux, uy = math.cos(t), math.sin(t)
    pts, best = [WHEELS[k] for k in "FLBR"], None
    for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
        ex, ey = x1 - x0, y1 - y0
        den = ux * ey - uy * ex
        if abs(den) < 1e-12:
            continue
        s = ((x0 - X_CG) * ey - (y0 - Y_CG) * ex) / den
        q = ((x0 - X_CG) * uy - (y0 - Y_CG) * ux) / den
        if s > 0 and -1e-9 <= q <= 1 + 1e-9:
            best = s if best is None else min(best, s)
    return G * best / H_CG


def rear_wheel_unloads():
    """Deceleration at which the rear wheel carries no load (rigid frame, load linear in x)."""
    xs = [p[0] for p in WHEELS.values()]
    xm = sum(xs) / 4
    x_eff = xm + sum((x - xm) ** 2 for x in xs) / (4 * (xm - WHEELS["B"][0]))
    return G * (x_eff - X_CG) / H_CG


def main():
    i = current_for(A_TARGET)
    print(f"full brake {A_TARGET} m/s2 at {M} kg: {i:.1f} A per hub on three hubs (limit {I_CAP:.0f} A)")
    print(f"stop from 10 km/h with 0.05 s delay: {stop(V0, A_TARGET, 0.05):.2f} m")
    a = decel(I_TIMEOUT)
    print(f"lost CAN bus: {a:.3f} m/s2 after 0.15 s, {stop(V0, a, 0.15):.2f} m, {0.15 + V0 / a:.2f} s")
    print(f"rear wheel unloads above {rear_wheel_unloads():.2f} m/s2")
    print("lateral   direction   tipping limit   brake + cornering")
    for a_lat in (0.4, 0.6, 0.8):
        brake = min(A_TARGET, math.sqrt(A_VECTOR ** 2 - a_lat ** 2))
        vec, th = math.hypot(brake, a_lat), math.degrees(math.atan2(a_lat, brake))
        print(f"{a_lat:4.1f}      {th:5.1f} deg   {tip_limit(th):.2f} m/s2       {vec:.2f} m/s2")

    from plotstyle import BLUE, GREY, INK, figure, save
    fig, ax = figure()
    for acc, d, c, lab in ((A_TARGET, 0.05, BLUE, "Brake lever"), (a, 0.15, GREY, "Lost CAN bus")):
        xs, ys, t = [], [], 0.0
        while True:
            v = V0 - acc * max(0.0, t - d)
            if v <= 0:
                break
            xs.append(V0 * min(t, d) + (V0 ** 2 - v ** 2) / (2 * acc)); ys.append(v * 3.6); t += 0.01
        s = stop(V0, acc, d)
        ax.plot(xs + [s], ys + [0], color=c, lw=2)
        ax.annotate(f"{lab}\n{s:.2f} m", (s, 0), (-8 if c == BLUE else 8, 14), textcoords="offset points",
                    ha="right" if c == BLUE else "left", color=c)
    ax.set(xlabel="Distance (m)", ylabel="Speed (km/h)", xlim=(0, 3.8), ylim=(0, 10.5))
    save(fig, __file__, "braking.svg")


if __name__ == "__main__":
    main()
