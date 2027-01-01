"""Wheel angles for the three driving modes and the parking position.

Frames: x forward, y left, angles counter-clockwise seen from above. Each wheel unit sits on the platform at its own
angle phi. The wheel controller works in the pivot frame (0 deg = middle between the hard stops), so the vehicle-frame
target is converted and, when needed, turned by 180 deg with the motor direction reversed.

Run: python swerve_kinematics.py
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

WHEELS = ("F", "L", "B", "R")
PHI = {"F": 110.00, "L": 203.01, "B": 290.00, "R": 16.99}   # mounting angle of each unit, deg
LIMIT = 110.0        # software limit, deg (hard stops at 120)
X_F, X_B = 0.240, -0.216   # front and rear wheel from the left/right wheel axis, m
U_TO_KAPPA = 2.0     # full yoke = 2.0 1/m, so the smallest radius is 0.5 m
DEADBAND = 2.0       # yoke deadband, deg


def wrap(a):
    return (a + 180.0) % 360.0 - 180.0


def curvature(u, v, a_lat_max=0.4):
    """Path curvature (1/m) from the yoke fraction u (-1..1) at speed v (m/s), limited by lateral acceleration."""
    k = u * U_TO_KAPPA
    return math.copysign(min(abs(k), a_lat_max / v ** 2), k) if v > 0 else k


def targets(mode, kappa=0.0):
    """Vehicle-frame wheel angles, deg."""
    return {
        "drive": {"F": math.degrees(math.atan(X_F * kappa)), "B": math.degrees(math.atan(X_B * kappa)), "L": 0.0, "R": 0.0},
        "turn": {"F": 90.0, "B": 90.0, "L": 0.0, "R": 0.0},
        "sideways": dict.fromkeys(WHEELS, 90.0),
        "park": {"F": 45.0, "B": 45.0, "L": -45.0, "R": -45.0},
    }[mode]


def to_pivot(wheel, theta):
    """(pivot angle, motor direction) of the branch inside +-110 deg with the smaller angle."""
    a = wrap(theta - PHI[wheel])
    b = wrap(a + 180.0)
    options = [(x, s) for x, s in ((a, 1), (b, -1)) if abs(x) <= LIMIT]
    return min(options, key=lambda o: abs(o[0]))


def main():
    print("mode       " + "".join(f"{w:>16s}" for w in WHEELS))
    for mode in ("drive", "turn", "sideways", "park"):
        cells = [to_pivot(w, t) for w, t in ((w, targets(mode)[w]) for w in WHEELS)]
        print(f"{mode:10s} " + "".join(f"{a:+11.2f} ({s:+d})" for a, s in cells))
    worst = max(min(abs(wrap(t - p)), 180 - abs(wrap(t - p))) for p in PHI.values() for t in range(360))
    print(f"every direction is reached within +-{worst:.0f} deg; the range used is +-{LIMIT:.0f} deg")
    print("front wheel at full yoke:")
    for kmh in (1.6, 5, 9.5, 10):
        k = curvature(1.0, kmh / 3.6)
        print(f"  {kmh:4.1f} km/h: {targets('drive', k)['F']:5.2f} deg, radius {1 / k:5.2f} m")

    from plotstyle import BLUE, GREY, INK, figure, save
    fig, ax = figure()
    v = [0.5 + 0.1 * i for i in range(91)]
    for a_lat, c in ((0.4, BLUE), (0.8, GREY)):
        ax.plot(v, [1 / curvature(1.0, x / 3.6, a_lat) for x in v], color=c, lw=2)
    ax.text(7.2, 11.6, "0.4 m/s² lateral", color=BLUE, ha="right")
    ax.text(9.4, 4.3, "0.8 m/s² lateral", color=GREY, ha="right")
    ax.text(0.5, 1.2, "0.5 m minimum radius", color=INK)
    ax.set(xlabel="Speed (km/h)", ylabel="Smallest turning radius (m)", xlim=(0, 9.6), ylim=(0, 18))
    save(fig, __file__, "turning_radius.svg")


if __name__ == "__main__":
    main()
