# Calculations

Each script runs alone with Python 3 and prints its results.

| Script | Question | Result |
|---|---|---|
| [pivot.py](pivot.py) | Do the bearings and the spindle carry the wheel load? | bearing static safety 3.8 or more; spindle 4.62 on yield without the notch and 1.86 with it; 2.51 in fatigue |
| [steering_drive.py](steering_drive.py) | Does the belt carry the motor torque? | tooth load 497 N, rated 498 N at the current limit; jackshaft safety 4.26 at stall |
| [fork.py](fork.py) | Is the fork strong enough? | 2.03 in the legs, 2.24 in the crown |

The target is a safety of 2 on yield. The shoulder fillet of the spindle is below it with the full notch factor, at a load peak of three times the static load. The steel is ductile and the fatigue safety in normal use is above its target of 1.5, so the fillet stays at 0.9–1.0 mm, the largest the corner of the bearing allows.

The belt sets the limit of the steering drive. The motor current is limited to 6.2 A for this reason.

Related simulations: [cable drum](../../simulation/cable-drum), [steering](../../simulation/steering), [braking](../../simulation/braking).
