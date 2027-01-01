"""Steering drive: toothed belt, jackshaft, bearings and the motor torque limit.

12 V worm gearmotor 169:1, jaw coupling, 10 mm jackshaft, 22-tooth pulley, AT5 belt 16 mm wide, 60-tooth pulley.

Run: python steering_drive.py
"""
import math

PITCH, Z1, Z2, L_BELT = 5.0, 22, 60, 455.0
T_LIMIT, T_STALL = 8.7e3, 160 * 9.81 * 10       # N*mm: gearbox torque at the 6.2 A limit (upper estimate), stall
FU_SPEC = 34.59                                  # N per cm width and tooth in mesh at 80 rpm
B_CM, ZE_MAX, F_PRE = 1.6, 12, 273.0             # belt width, teeth counted at most, pretension per strand N
F_SIDE = 1100.0                                  # N, upper bound of the side load on the jackshaft
Z_LOW, Z_UP, Z_BELT = 253.5, 295.0, 279.5        # mm, bearing and belt planes
D_SHAFT, RE = 10.0, 750.0                        # mm, MPa (42CrMo4+QT)

d1, d2 = Z1 * PITCH / math.pi, Z2 * PITCH / math.pi


def centre_distance():
    lo, hi = 50.0, 200.0
    for _ in range(60):
        c = (lo + hi) / 2
        length = 2 * c + math.pi * (d1 + d2) / 2 + (d2 - d1) ** 2 / (4 * c)
        lo, hi = (c, hi) if length < L_BELT else (lo, c)
    return lo


def main():
    c = centre_distance()
    wrap = 180 - 2 * math.degrees(math.asin((d2 - d1) / (2 * c)))
    ze = min(int(Z1 * wrap / 360), ZE_MAX)
    fe, fu = T_LIMIT / (d1 / 2), FU_SPEC * ze * B_CM * 1.0
    print(f"belt: centre distance {c:.2f} mm, {ze} teeth in mesh on the small pulley")
    print(f"  tooth load {fe:.0f} N at the current limit, rated {fu:.0f} N: ratio {fu / fe:.3f}")
    print(f"  steering torque at the spindle up to {T_LIMIT * Z2 / Z1 * 0.95 / 1e3:.1f} N*m")
    span = Z_UP - Z_LOW
    r_up, r_low = F_SIDE * (Z_BELT - Z_LOW) / span, F_SIDE * (Z_UP - Z_BELT) / span
    print(f"jackshaft bearings at {F_SIDE:.0f} N side load: static safety {1960 / r_up:.2f} (6000-2RS), {1900 / r_low:.2f} (KFL000)")
    w = math.pi * D_SHAFT ** 3 / 32
    m = r_low * (Z_BELT - Z_LOW)
    vm = math.hypot(m / w, math.sqrt(3) * T_STALL / (2 * w))
    print(f"jackshaft at the belt, stall torque {T_STALL / 1e3:.1f} N*m: {vm:.0f} MPa, safety {RE / vm:.2f}")


if __name__ == "__main__":
    main()
