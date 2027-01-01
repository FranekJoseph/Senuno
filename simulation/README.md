# Simulation

| Folder | Model | Main result |
|---|---|---|
| [steering](steering) | wheel angles in all modes, turning radius, steering torque | all directions inside ±110° |
| [braking](braking) | stopping distance, tipping limit | 2.55 m from 10 km/h |
| [cable-drum](cable-drum) | rotation capacity of the cable | 305°, needed 240° |
| [power-switch](power-switch) | soft start and quick off/on, ngspice | 152 °C without Q3, 76 °C with it |
| [main-board](main-board) | power-hold timer and bus clamp, ngspice | 3.5 s hold, clamp on at 45.0 V |

## Run

Python 3 with matplotlib. The two circuit simulations also need KiCad 10, because they use its ngspice library. Set `NGSPICE_DLL` if KiCad is not in the default folder.

```
python simulation/steering/swerve_kinematics.py
```

Each script prints its results and writes its plot next to itself.

## Steering

![Turning radius](steering/turning_radius.svg)

The yoke asks for a curvature. Above 1.6 km/h the lateral acceleration sets the limit.

`steering_torque.py` compares the torque to turn a loaded tyre on the spot with the torque of the drive. The need is 7.4–15.8 N·m, or 11.1–23.8 N·m with a margin of 1.5. The drive gives 11.9–22.5 N·m. Both are ranges, because tyre friction and gearbox efficiency vary. At the unfavourable ends the margin of 1.5 is not reached.

## Braking

![Braking](braking/braking.svg)

The rear wheel unloads above 1.05 m/s², so the model brakes with three wheels. The motor constant of 0.392 N·m/A is an assumption. With a lower constant the 23 A limit makes the stop longer, for example about 3.2 m at 0.30 N·m/A.

## Cable drum

![Cable drum](cable-drum/cable_drum.svg)

The cable has a constant length. In one end state it lies tight on the hub, in the other it lies against the wall. The model compares both spirals. A smaller hub gives more rotation, and the bend radius of the cable limits it at 40 mm.

The standoffs of the lid take some space at the wall. Seen as a smaller wall radius of 1.3 to 2.5 mm, they leave 279–291°. The lower bound of the estimate is 243°, just above the 240° needed.

## Power switch

![Quick off and on](power-switch/quick_off_on.svg)

The plot shows the worst case: strongest driver light, C2 10 % below nominal, off for 0.5 s. It uses the models of Infineon and Vishay. `power_switch.py` runs the same circuit with simple fitted models and gets 150 °C and 75 °C.

The soft start takes 0.06–0.17 s from 10 to 90 %. The current into the 5 mF bus is 3.0 A with typical driver light.

## Main board

![Hold timer](main-board/hold_timer.svg)

The release time varies with the capacitor, the supply and the comparator. The design window is 2.35–4.65 s. In 1,000 random tolerance sets the time was 2.65–5.17 s with a median of 3.87 s: never too short, and above the window in 58 sets. A long time only delays the switch-off.
