# Specifications

Values are from the CAD model, the data sheets and the calculations in this repository.

## Vehicle

| | |
|---|---|
| Footprint | fits a 680 mm circle; skirt and deck 676 mm |
| Overall height | 1.56 m to the top of the display |
| Deck | 10 mm aluminium plate, 676 mm diameter |
| Mass | 93 kg (calculated) |
| Rated rider | 98 kg |
| Rated total mass | 191.3 kg |
| Rider position | standing, both hands on the yoke |

## Motion

| | |
|---|---|
| Drive | 9.5 km/h, 0.7 m/s² |
| Turn on the spot | 60°/s |
| Sideways | 3 km/h |
| Smallest turning radius in Drive | 0.5 m up to 1.6 km/h, 4.8 m at 5 km/h |
| Steering range per wheel | ±110° used, hard stops at ±120° |
| Full brake | 1.6 m/s², 2.55 m from 10 km/h (calculated) |

## Drive and steering

| | |
|---|---|
| Hub motors | 4 × 250 W, 36 V, 15 pole pairs, tyre 200 × 38 mm |
| Motor controllers | 4 × 75 V / 100 A, VESC firmware, 17 A drive and 23 A brake limit |
| Steering motors | 4 × 12 V worm gearmotor, 169:1, 35 rpm |
| Belt stage | 22 to 60 teeth, AT5, 16 mm wide, 455 mm long |
| Current limit per steering motor | 6.2 A at standstill, 4.5 A rolling |
| Angle sensor | AS5047P, 14 bit, magnet on the spindle axis |

## Power

| | |
|---|---|
| Battery | 10S3P Samsung INR21700-40T, 36 V, 432 Wh |
| Range | 10.5 km at constant speed, 7.4 km with frequent stops (estimated, 188.7 kg) |
| Main fuse | 40 A, 14 × 51 mm, DC rated |
| Main switch | one 100 V, 1.7 mΩ MOSFET with soft start |
| Bus clamp | 45.0 V on, 44.0 V off, 2.7 Ω |
| 12 V supply | 30 A converter, one 10 A fuse per wheel board |
| Charger | 42 V, 4 A |

## Electronics

| | Main board | Wheel board | Power switch |
|---|---|---|---|
| Quantity | 1 | 4 | 1 |
| Size | 100 × 130 mm | 100 × 100 mm | 60 × 45 mm |
| Layers | 2 | 2 | 2 |
| Parts on the board | 93 | 44 | 14 |
| Processor | ESP32-S3 module | ESP32-S3 module | none |
