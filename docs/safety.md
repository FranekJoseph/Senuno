# Safety functions

Three functions work without a processor: the emergency stop, the power-hold timer and the bus clamp. The other functions are rules for the boards and the motor controllers.

## Emergency stop

The button opens a normally closed contact. A cut wire has the same effect.

| Time | Event |
|---|---|
| 0 ms | Hardware holds the processor of the main board in reset and blocks the power-hold circuit |
| 150 ms | The motor controllers see no command and brake by themselves |
| 2.10 s | The vehicle stands still from 10 km/h after 3.12 m (calculated, 191.3 kg) |
| 2.35–4.65 s | The hold timer runs out and the power switch opens (design window; 3.5 s nominal) |

The order matters. The motor controllers need the 36 V bus to brake, so the bus stays on until the vehicle has stopped. The timer is a 2,200 µF capacitor with a window comparator (TLV6700) and a photo relay (CPC1017N).

## Braking

Braking is electric. There is no friction brake.

- The brake lever commands up to 1.6 m/s². From 10 km/h this gives 2.55 m (calculated).
- The brake lever wins over the accelerator.
- At 1.05 m/s² the rear wheel carries no load. While driving forward, it therefore gets 15 % of the brake current.
- In a curve the brake is reduced so that braking and cornering together stay below 1.65 m/s². The lowest tipping limit is 1.70 m/s² at 0.8 m/s² lateral.
- If the power bus opens, the wheels roll freely. The fuse, the power switch and the battery management system are in this path, so each of them must stay closed while the vehicle moves.

## Bus clamp

Braking returns energy to the battery. If the battery management system opens, this energy would raise the bus voltage.

A comparator connects a 2.7 Ω brake resistor at 45.0 V and disconnects it at 44.0 V. Over tolerances and −40 to 85 °C it turns on between 43.4 V and 46.4 V (simulated). All semiconductors and capacitors on the bus are rated for 60 V or more.

## Faults

| Fault | Reaction |
|---|---|
| Wheel board, yoke board or motor controller silent for 150 ms | Brake to a stop, fault latched |
| Wheel more than 15° from its target for 0.5 s | Reduced brake to a stop, fault latched |
| Steering motor turns the wrong way or the angle does not change | Steering motor off at once, brake to a stop |
| Angle sensor: parity error, magnet lost, jump of more than 2° per ms | Steering motor off, brake to a stop |
| Lever signal outside its window | Value set to zero, brake to a stop |
| Battery below 31 V at rest | Brake to a stop |
| Main-board control loop slower than 100 ms | Brake to a stop |

A latched fault ends only with switching off. The last eight fault codes are kept in memory.

## Steering

- A wheel keeps its angle when its motor is off. The design assumes that the 169:1 worm gear is self-locking.
- Software limits the angle to ±110°. Steel stops limit it to ±120°, so the cable in the drum cannot be overwound.
- The driving mode changes only at standstill with the accelerator released. Two opposite wheels move at a time.
- Parked, the wheels stand in an X. In this position no rolling direction is free.

## Charging

When a charger is connected, the main board refuses to drive.
