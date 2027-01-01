"""Rotation capacity of the cable drum between the steered wheel and the platform.

The hub-motor cable lies in one layer between a rotating hub and a fixed wall. Turning one way winds it onto the hub,
turning the other way lays it against the wall. In each end state the cable is a spiral plus one straight tangent.
The cable length is constant, so the difference between the two end states is the usable rotation.

Run: python cable_drum.py
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

D = 9.5                  # cable diameter, mm (12 x 0.5 mm2, highly flexible)
WALL_APOTHEM = 98.5      # inner apothem of the 18-sided wall, mm
HUB_D = 80.0             # hub diameter, mm
STOP = 120.0             # hard stop, deg each way
RW = WALL_APOTHEM - D / 2


def spiral_len(r0, turn, pitch, n=1500):
    b = pitch / (2 * math.pi)
    return sum(math.hypot(r0 + b * (i + 0.5) * turn / n, b) * turn / n for i in range(n))


def wound(length, rh, rw, tight):
    """Total angle (rad) covered by the cable in the tight state (on the hub) or the loose state (on the wall)."""
    lo, hi = 0.0, 40.0
    for _ in range(50):
        t = (lo + hi) / 2
        if tight:
            rho = rh + D * t / (2 * math.pi)
            ok = rho < rw and spiral_len(rh, t, D) + math.sqrt(rw * rw - rho * rho) < length
        else:
            rho = rw - D * t / (2 * math.pi)
            ok = rho > rh and spiral_len(rw, t, -D) + math.sqrt(rho * rho - rh * rh) < length
        lo, hi = (t, hi) if ok else (lo, t)
    rho = rh + D * lo / (2 * math.pi) if tight else rw - D * lo / (2 * math.pi)
    return lo + (math.acos(rho / rw) if tight else math.acos(rh / rho))


def best(hub_d, rw=RW, step=20):
    """Cable length with the largest rotation: (length mm, rotation deg, tight turns, loose turns)."""
    rh, out = hub_d / 2 + D / 2, None
    for length in range(800, 1400, step):
        a, b = wound(length, rh, rw, True), wound(length, rh, rw, False)
        if out is None or a - b > out[1]:
            out = (length, a - b, a, b)
    return out[0], math.degrees(out[1]), out[2] / (2 * math.pi), out[3] / (2 * math.pi)


def main():
    print("hub  cable  rotation  tight   loose")
    rows = []
    for hub in (100, 95, 90, 85, 80):
        L, rot, a, b = best(hub)
        rows.append((hub, rot))
        print(f"{hub:3d}  {L:4d}   {rot:6.1f}    {a:.2f}    {b:.2f}")
    print(f"needed: 2 x {STOP:.0f} = {2 * STOP:.0f} deg; the {HUB_D:.0f} mm hub gives {rows[-1][1]:.1f} deg")
    print(f"bend radius on the hub: {HUB_D / 2:.0f} mm at the cable surface, {HUB_D / 2 + D / 2:.2f} mm at its centre")
    print("with the lid standoffs taken as a smaller wall radius:")
    for dr in (1.30, 2.50):
        print(f"  -{dr:.2f} mm -> {best(HUB_D, RW - dr)[1]:.0f} deg")

    from plotstyle import BLUE, GREY, INK, figure, save
    fig, ax = figure()
    ax.axhline(2 * STOP, color=INK, lw=1, ls=(0, (4, 3)))
    ax.text(100.4, 2 * STOP + 4, "needed: 240°", ha="left")
    ax.plot([r[0] for r in rows], [r[1] for r in rows], color=GREY, lw=1.5)
    for hub, rot in rows:
        ax.plot(hub, rot, "o", ms=8, color=BLUE if hub == HUB_D else GREY)
        ax.annotate(f"{rot:.0f}°", (hub, rot), (0, 9), textcoords="offset points", ha="center")
    ax.set(xlabel="Hub diameter (mm)", ylabel="Rotation capacity (°)", ylim=(150, 340), xlim=(103.5, 78))
    save(fig, __file__, "cable_drum.svg")


if __name__ == "__main__":
    main()
