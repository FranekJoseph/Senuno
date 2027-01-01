# Material made by others

Trade names belong to their owners. Naming a part is not an endorsement by its maker.

## In this repository

| What | Where | Licence |
|---|---|---|
| KiCad symbols, footprints and 3D models, and parts derived from them | `electronics/*/*.kicad_sch`, `*.kicad_pcb`, `*.step`, `electronics/lib/` | CC BY-SA 4.0 with the KiCad library exception, https://www.kicad.org/libraries/license/ |

The project footprints in `electronics/lib/senuno.pretty` follow the land patterns in the data sheets of Infineon, Vishay, Littelfuse, Murata and HRO.

## Not in this repository

| What | Used for | Where to get it |
|---|---|---|
| SPICE model of the VOM1271 | Simulation of the power switch | Vishay, https://www.vishay.com/en/product/83469/ |
| SPICE model of the IPB017N10N5LF (OptiMOS 5 Linear FET) | Simulation of the power switch | Infineon, https://www.infineon.com/ |
| CAD model of the steering gearmotor | Clearance checks in the wheel module. The assembly leaves this body out | the motor supplier |
| ngspice | Circuit simulation | ships with KiCad, https://ngspice.sourceforge.io/ |
| VESC firmware | Motor controllers | https://github.com/vedderb/bldc, GPL-3.0 |

The waveforms in `simulation/power-switch/data` are simulation results. They contain no model text.

The plots use Source Sans 3 by Adobe, SIL Open Font License 1.1. The letters are drawn as outlines, so the font file is not included.
