"""Wheel fork: bent steel legs (S700MC, 5 mm) and the crown plate (S960MC, 5 mm).

Load case: three times the static load with full side friction at the tyre, without help from the clamped axle.

Run: python fork.py
"""
import math

W, MU = 938.33, 0.8                     # N per wheel unit, tyre friction
N, F = 3 * W, 3 * MU * W                # N, vertical and sideways
H, S, T = 112.0, 87.0, 5.0              # mm: crown underside to axle, gap between the legs, sheet thickness
Z_CROWN, W_LEG = 208.0, 90.0            # mm: crown underside above ground, leg width at the bend
SLOT = 8.0                              # mm, half width of the cable slot in the crown
RE_LEG, RE_CROWN = 700.0, 960.0         # MPa

d = S + T
m_top = F / 2 * H
axial = (F * Z_CROWN - 2 * m_top) / d
leg = m_top / (W_LEG * T ** 2 / 6) + (N / 2 + axial) / (W_LEG * T)
lever = (S + T) / 2 - 35.0
v = max(abs(N / 2 + axial), abs(axial - N / 2))
crown = (m_top + v * lever) / ((math.pi * 35 - 2 * SLOT) * T ** 2 / 6)

if __name__ == "__main__":
    print(f"load case: N {N:.0f} N, side force {F:.0f} N")
    print(f"leg at the bend: {leg:.0f} MPa, safety {RE_LEG / leg:.2f}")
    print(f"crown at the spindle flange: {crown:.0f} MPa, safety {RE_CROWN / crown:.2f}")
