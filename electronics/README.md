# Electronics

Three boards, made in KiCad 10. All have two layers with 1 oz copper.

| | [Main board](mb) | [Wheel board](wb) | [Power switch](sw1b) |
|---|---|---|---|
| Task | controls the vehicle, holds the power on, clamps the bus | turns one wheel to its angle | connects the battery to the bus |
| Quantity | 1 | 4 | 1 |
| Size | 100 × 130 mm | 100 × 100 mm | 60 × 45 mm |
| Parts | 93 | 44 | 14 |
| Schematic | [PDF](mb/schematic.pdf) | [PDF](wb/schematic.pdf) | [PDF](sw1b/schematic.pdf) |
| Parts list | [CSV](mb/bom.csv) | [CSV](wb/bom.csv) | [CSV](sw1b/bom.csv) |
| Gerber and drill | [folder](mb/gerbers) | [folder](wb/gerbers) | [folder](sw1b/gerbers) |
| 3D model | [STEP](mb/mb.step) | [STEP](wb/wb.step) | [STEP](sw1b/sw1b.step) |

Open the `.kicad_pro` file in a board folder. Project symbols and footprints are in [lib](lib) and load through relative paths.

## Main board

![Main board](mb/render-top.png)

An ESP32-S3 module reads the yoke, calculates the wheel angles and sends all commands over CAN. Three circuits beside it work without the processor:

- **Emergency stop.** The contact pulls the processor into reset through Q_E and blocks the power hold through Q_E2.
- **Power hold.** A 2,200 µF capacitor feeds a photo relay in the loop of the power switch. A window comparator opens the relay 3.5 s after the processor stops (nominal).
- **Bus clamp.** An LM393 compares the bus with a TL431 reference. A UCC27517 drives a 100 V MOSFET that connects a 2.7 Ω resistor at 45.0 V.

Tracks above 40 V keep 0.6 mm to all other nets.

## Wheel board

![Wheel board](wb/render-top.png)

The board lies on the lid of the cable drum. An AS5047P on its lower side reads the magnet in the spindle with 14 bit. Two BTN8962TA half bridges drive the 12 V steering motor at 20 kHz. Idle and fault state is "bridge off": the motor coasts and the worm gear holds the wheel.

A DIP switch sets the position F, L, B or R. Each board passes the CAN bus on to the next one and connects the motor controller of its wheel.

## Power switch

![Power switch](sw1b/render-top.png)

One IPB017N10N5LF MOSFET switches the + line. Two VOM1271 photovoltaic drivers make the gate voltage, so the board needs no supply and no processor. It is on while current flows through its control loop.

C1 sets the ramp of the bus voltage. A transistor, Q3, discharges C1 when the switch opens. Without it, switching off and on again within half a second removes the ramp and the MOSFET reaches 152 °C. With it the peak is 76 °C. See [simulation/power-switch](../simulation/power-switch).

## Checks

| | Main board | Wheel board | Power switch |
|---|---|---|---|
| Electrical rules | 0 errors, 0 warnings | 0 errors, 0 warnings | 0 errors, 0 warnings |
| Design rules | 0 errors, 24 warnings | 0 errors, 16 warnings | 0 errors, 0 warnings |
| Unconnected items | 0 | 0 | 0 |
| Schematic and layout | match | match | match |

All warnings are silkscreen lines of connectors that stand over the board edge. The design rules are in the `.kicad_dru` file of each board and are stricter than the limits of the factory.
