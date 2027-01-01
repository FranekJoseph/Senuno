"""Steering torque at standstill: what the tyre needs and what the drive gives.

Need: a loaded tyre patch turned on the spot, T = 2/3 * N * (mu * a), with a margin of 1.5.
Supply: 12 V worm gearmotor 169:1 at the 6.2 A current limit, through a 22T/60T toothed belt.

Run: python steering_torque.py
"""
N = 938.33                      # N, load on one wheel unit when the frame rests on two opposite units
MU_A = (11.78e-3, 25.32e-3)     # m, friction coefficient times patch radius, low and high estimate
MARGIN = 1.5
T_GEARBOX = (4.6, 8.7)          # N*m at the gearbox shaft at 6.2 A, low and high estimate (8.7 = belt rating)
RATIO, ETA = 60 / 22, 0.95

need = [2 / 3 * N * x for x in MU_A]
have = [t * RATIO * ETA for t in T_GEARBOX]
if __name__ == "__main__":
    print(f"needed at the spindle     {need[0]:5.1f} - {need[1]:5.1f} N*m")
    print(f"with a margin of {MARGIN}      {need[0] * MARGIN:5.1f} - {need[1] * MARGIN:5.1f} N*m")
    print(f"available at the spindle  {have[0]:5.1f} - {have[1]:5.1f} N*m")
