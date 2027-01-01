"""Steering pivot: bearings, spindle and hard stop.

The spindle turns on two SKF 32007 X tapered roller bearings, back to back. All loads are per wheel unit.

Run: python pivot.py
"""
import math

W = 938.33                       # N, load on one unit when the frame rests on two opposite units (191.3 kg total)
MU = 0.8                         # tyre friction, upper value
Z_LOWER = 225.0                  # mm above ground, back face of the lower bearing
T_B, D_I, D_O = 18.0, 35.0, 62.0  # bearing width, bore, outside diameter, mm
C0, E, Y0, Y = 54000.0, 0.46, 0.7, 1.3
SHOULDER, CUP = 10.0, 14.0       # mm, housing shoulder between the cups; cup width
RE, RM = 650.0, 900.0            # MPa, 42CrMo4+QT
STOP_TORQUE = 60e3               # N*mm

inset = T_B / 2 - (D_I + D_O) / 4 * math.tan(math.atan(E / 1.5))
z_low = Z_LOWER + inset
z_up = Z_LOWER + T_B + SHOULDER + T_B - inset
span = z_up - z_low
area = math.pi / 4 * (35 ** 2 - 20 ** 2)
w_b = math.pi * (35 ** 4 - 20 ** 4) / (32 * 35)


def bearing_safety(n, f):
    """Static safety C0/P0 with axial force n and ground force f at the tyre."""
    r_up = f * z_low / span
    r_low = r_up + f
    fa_low = max(r_low / (2 * Y), r_up / (2 * Y) + n)
    fa_up = max(r_up / (2 * Y), fa_low - n)
    return C0 / max(r_low, 0.5 * r_low + Y0 * fa_low, r_up, 0.5 * r_up + Y0 * fa_up)


def notch_factor(d_big=44.0, d=35.0, r=0.9):
    """Shoulder fillet in bending (Roark, stepped round shaft)."""
    h = (d_big - d) / 2
    q, t = h / r, 2 * h / d_big
    s = math.sqrt(q)
    c = (1.232 + 0.832 * s - 0.008 * q, -3.813 + 0.968 * s - 0.260 * q,
         7.423 - 4.868 * s + 0.869 * q, -3.839 + 3.070 * s - 0.600 * q)
    return sum(k * t ** n for n, k in enumerate(c))


def main():
    drop = 1 + math.sqrt(1 + 2 * 50 * 250 / W)      # 50 mm drop on a 250 N/mm tyre
    print(f"bearing span {span:.1f} mm")
    for name, n, f in (("standing", W, 0), ("50 mm drop", drop * W, 0), ("full brake on a bump", 2 * W, 2 * MU * W),
                       ("3 x load with full side friction", 3 * W, 3 * MU * W)):
        print(f"  {name:34s} N {n:5.0f} N, F {f:5.0f} N: bearing static safety {bearing_safety(n, f):5.1f}")
    m, tau = 3 * MU * W * z_low, STOP_TORQUE / (2 * w_b)
    vm = math.hypot(m / w_b + 3 * W / area, math.sqrt(3) * tau)
    kt = notch_factor()
    print(f"spindle at the lower bearing, 3 x load plus the stop torque: {vm:.0f} MPa")
    print(f"  safety on yield {RE / vm:.2f} without the notch, {RE / (kt * vm):.2f} with the notch factor {kt:.2f}")
    kf = 1 + 0.9 * (kt - 1)
    se = 0.5 * RM * 4.51 * RM ** -0.265 * 1.24 * 35 ** -0.107
    s_a = kf * MU * W * z_low / w_b
    s_m = kf * math.hypot(W / area, math.sqrt(3) * 15.7e3 * 60 / 22 / (2 * w_b))
    print(f"  fatigue safety in normal use {1 / (s_a / se + s_m / RM):.2f} (Goodman)")
    lug, tooth = 30.0, 90.0
    force = STOP_TORQUE / ((38 + 45) / 2)
    print(f"hard stop at +-{180 - (lug + tooth) / 2:.0f} deg; contact safety {240 / (force / (6.0 * 7.0)):.1f} at 60 N*m")


if __name__ == "__main__":
    main()
