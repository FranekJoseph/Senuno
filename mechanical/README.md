# Mechanical

The vehicle is a round steel platform with four identical wheel modules, an aluminium deck on four posts, a rolled skirt and a steering post. Plates are laser cut, bent and bolted. Nothing is welded.

| Folder | Content |
|---|---|
| [step/assembly](step/assembly) | the whole vehicle and each module, STEP AP214 |
| [step/parts](step/parts) | one STEP file per part |
| [stl](stl) | printed parts |
| [drawings](drawings) | PDF drawings and DXF files for cutting, sorted by process |
| [calculations](calculations) | strength and sizing calculations, Python |

Part numbers start with the module number.

| Module | Name | Mass | Main parts |
|---|---|---|---|
| M1 | Steering pivot | wheel module | spindle 42CrMo4, housing 6082-T6, two SKF 32007 X bearings |
| M2 | Steering drive | wheel module | 12 V worm gearmotor, jaw coupling, jackshaft, AT5 belt 22:60 |
| M3 | Fork and hub mount | wheel module | crown S960MC, legs and base plate S700MC, all 5 mm |
| M4 | Cable drum and lid | wheel module | 18-sided drum 5754, lid 6082, printed hub |
| M6 | Platform with battery and power parts | 13.5 kg | 5 mm steel disc of 640 mm, electronics plate, battery tray |
| M7 | Deck | 12.8 kg | 10 mm 6082-T651 plate of 676 mm, four posts |
| M8 | Skirt | 4.7 kg | 3 mm aluminium, rolled, eight ribs |
| M9 | Steering post and head | 9.2 kg | tube 48.3 × 3.2 mm, steering shaft in two ball bearings |
| M10 | Yoke | 2.4 kg | 22 mm steel bar, display stalk, yoke-board box |

One wheel module is M1 to M4 with the hub motor, the motor controller and the wheel board. It weighs 12.1 kg. Masses come from the CAD volumes and the data sheets of the bought parts.

## Wheel module

![Wheel module](../images/wheel-module.png)

**Pivot.** The spindle carries the wheel load and the bending moment from the tyre. Two tapered roller bearings sit back to back in an aluminium housing, 42.9 mm apart between their load centres. A slotted nut sets the preload. The spindle has a 20 mm bore for the motor cable, so the cable leaves on the steering axis.

**Steering drive.** A worm gearmotor drives a 10 mm jackshaft through a jaw coupling. The belt stage adds a ratio of 2.73. The jackshaft has its own two bearings, so the gearbox shaft carries torque only. The gearmotor itself is missing in the STEP files, because its model belongs to the supplier.

**Fork.** Two bent legs are screwed under the crown. The load path is tyre, axle, legs, crown, spindle. At three times the static load with full side friction, the safety against yield is 2.03 in the legs and 2.24 in the crown.

**Cable drum.** The motor cable lies in one layer between a rotating hub of 80 mm and the fixed wall. It winds onto the hub in one direction and against the wall in the other. This allows ±120° without slip rings.

![Cable drum](../images/cable-drum.png)

**Clearance.** The CAD sweep over ±120° gives a smallest gap of 10.6 mm, between the fork leg and the drive bracket. The tyre keeps 11.4 mm to the gearmotor, or 9.2 mm in a calculation with square tyre shoulders. A turning module keeps about 20 mm to the other modules and the structure.

## Notes on the files

- Drawings that state "as drawn" take priority over the STEP file, for example for bend reliefs.
- There is no drawing for the fork leg M3-02. Its shape is in the STEP file.
- Bought parts, boards and the battery appear as simplified bodies.
