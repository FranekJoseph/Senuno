# SENUNO

A round electric vehicle for one standing rider. Four steered wheels let it drive, turn on the spot and move sideways.

![SENUNO](images/hero.png)

Website with interactive 3D models: [franekjoseph.github.io/Senuno](https://franekjoseph.github.io/Senuno/)

SENUNO is an engineering design. This repository holds the CAD models, the drawings, three circuit boards, the calculations and the circuit simulations.

| | |
|---|---|
| Footprint | 680 mm circle |
| Mass | 93 kg |
| Rated rider | 98 kg |
| Drive | 4 × 250 W hub motors, 9.5 km/h |
| Sideways, turn on the spot | 3 km/h, 60°/s |
| Steering | 4 wheels, each ±110° |
| Battery | 36 V, 432 Wh |
| Electronics | 3 board designs, 6 boards in the vehicle, CAN bus at 500 kbit/s |

All values: [docs/specifications.md](docs/specifications.md).

<img src="images/scale.png" alt="Side view with a 1.80 m rider. The deck is 390 mm above the ground, the display is at 1,564 mm." width="300">

The deck is 390 mm above the ground. The display is at 1,564 mm. The figure is 1.80 m tall.

## Mechanical design

![Exploded view](images/exploded.png)

A 5 mm steel platform carries four identical wheel modules, the battery and the electronics. The deck is a 10 mm aluminium plate on four posts. A rolled aluminium skirt closes the side. Every part stays inside the 680 mm circle, so turning on the spot needs no extra space.

![Wheel module](images/wheel-module.png)

**Wheel module.** Each module drives, steers and measures its own angle. A hollow steel spindle turns in two tapered roller bearings. A 12 V worm gearmotor (169:1) turns it through a toothed belt with 22 and 60 teeth. The hub motor hangs in a fork of high-strength steel.

**Cable drum.** The hub-motor cable winds and unwinds in a flat drum around the spindle. This allows ±120° between steel stops and needs no slip rings. The usable range is ±110°. A wheel that needs a larger angle turns the other way and reverses its motor.

![Cable drum](images/cable-drum.png)

More: [mechanical](mechanical).

## Electronics

![The three boards](images/boards.png)

```mermaid
flowchart LR
  Y[Yoke board] <-->|CAN| M[Main board]
  M <-->|CAN| W[4 wheel boards] --> S[4 steering motors]
  M <-->|CAN| V[4 motor controllers] --> H[4 hub motors]
  B[Battery 36 V] --> P[Power switch] --> V
  P --> C[12 V converter] --> W
  C --> M
  M -->|hold loop| P
```

- **Main board.** Reads the yoke and sends four wheel angles and the motor currents every 20 ms.
- **Wheel board.** Turns one wheel to its angle with a 14-bit magnetic sensor and a 12 V bridge.
- **Power switch.** Connects the battery through one MOSFET with a soft start, without a processor.

The emergency stop, the power-hold timer and the overvoltage clamp are hardware circuits. They work when the processor does not.

More: [electronics](electronics), [safety functions](docs/safety.md).

## Steering and control

The yoke is a sensor. It has no mechanical link to the wheels. The main board turns its angle into a curvature and calculates the angle of each wheel.

| Mode | Front, rear wheel | Side wheels | Motion |
|---|---|---|---|
| Drive | steer in opposite directions | 0° | curve with a radius of 0.5 m or more |
| Turn | 90° | 0° | rotation about the centre |
| Sideways | 90° | 90° | left or right |
| Parked | 45° | −45° | none |

The modes change only at standstill. In Drive, the curvature is limited so that the lateral acceleration stays below 0.4 m/s².

More: [architecture](docs/architecture.md), [CAN bus](docs/can-bus.md).

## Results

The values below are calculated or simulated. Each one links to its model.

| Question | Result | Model |
|---|---|---|
| Stop from 10 km/h, 191.3 kg | 2.55 m at 1.6 m/s² | [calculated](simulation/braking) |
| Stop after the CAN bus is lost | 3.12 m, by the motor controllers alone | [calculated](simulation/braking) |
| Tipping limit, full brake in a curve | 1.70 m/s², the brake is limited to 1.65 | [calculated](simulation/braking) |
| Rotation of the cable drum | 305°, needed 240° | [calculated](simulation/cable-drum) |
| Cable drum with its lid standoffs | 279–291° | [estimated](simulation/cable-drum) |
| Fork at three times the static load | safety 2.03 on yield | [calculated](mechanical/calculations) |
| Power switch, off and on within 0.5 s | 152 °C without Q3, 76 °C with it, limit 150 °C | [simulated](simulation/power-switch) |
| Bus clamp, all tolerances | on between 43.4 V and 46.4 V | [simulated](simulation/main-board) |

![Current in the power switch](simulation/power-switch/quick_off_on.svg)

The power switch shows why the simulation was useful. Switching off and on again quickly left a capacitor charged and removed the soft start. One small transistor, Q3, discharges it. The peak falls from 152 °C to 76 °C.

## Repository

| Folder | Content |
|---|---|
| [mechanical](mechanical) | STEP models, drawings, cutting files, printed parts, calculations |
| [electronics](electronics) | KiCad projects, schematics, parts lists, Gerber files |
| [simulation](simulation) | steering, braking, cable drum and circuit simulations |
| [docs](docs) | specifications, architecture, CAN bus, safety functions |

Firmware is not part of this repository. The documents define its messages, modes and limits.

## Licence

All rights reserved. See [LICENSE.md](LICENSE.md). Material made by others is listed in [THIRD-PARTY.md](THIRD-PARTY.md).
