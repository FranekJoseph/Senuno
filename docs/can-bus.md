# CAN bus

One bus at 500 kbit/s connects the main board, the four wheel boards, the four motor controllers and the yoke board.

- Backbone: yoke board, main board, then the wheel boards F, L, B and R. About 4.1 m, 5.2 m at most.
- Termination: 120 Ω at the yoke board and at wheel board R. Each wheel board carries the resistor, and a link plug on P6 connects it.
- Stubs: each motor controller hangs on its wheel board with a stub of 0.44 m at most.
- SENUNO frames use 11-bit identifiers, 8 data bytes, little-endian. VESC frames use 29-bit identifiers, big-endian.
- Calculated bus load: 28.3 % with worst-case bit stuffing. Longest queue: about 5.2 ms.

## Messages

| ID | Name | From → to | Rate | Content |
|---|---|---|---|---|
| 0x020 | MB_HEART | main → wheel, yoke | 50 Hz | state, mode, speed, battery, fault code, warnings, nodes present, bus voltage |
| 0x021 | MB_STEER | main → wheel | 50 Hz | four wheel angles F, L, B, R |
| 0x031–0x034 | WB_STATUS | wheel → main | 50 Hz | angle, supply current, 12 V level, state, fault bits |
| 0x040 | YB_INPUT | yoke → main | 50 Hz | yoke angle, accelerator, brake, fault bits, state |
| 0x10B–0x10E | SET_CURRENT | main → VESC 11–14 | 50 Hz | drive current in mA, 0–17 A |
| 0x20B–0x20E | SET_CURRENT_BRAKE | main → VESC 11–14 | same slot | brake current in mA |
| 0x90B–0x90E | STATUS 1 | VESC → main | 50 Hz | electrical speed, motor current, duty |
| 0x100B–0x100E | STATUS 4 | VESC → main | 50 Hz | transistor and motor temperature, input current |
| 0x1B0B–0x1B0E | STATUS 5 | VESC → main | 10 Hz | tachometer, input voltage |

The VESC identifiers are the command number followed by the controller number: 11 F, 12 L, 13 B, 14 R.

## Payloads

**0x020 MB_HEART**

| Byte | Content |
|---|---|
| 0 | bits 0–3 state, bits 4–5 button light, bit 6 rolling, bit 7 wheels re-orienting |
| 1 | mode, latched direction, release-accelerator flag, bench flag |
| 2 | speed, 0.1 km/h |
| 3 | battery charge, % |
| 4 | fault code |
| 5 | warnings |
| 6 | nodes present |
| 7 | bus voltage, 0.2 V |

States: 0 STARTUP, 1 READY, 2 DRIVE, 3 TURN, 4 SIDEWAYS, 5 FAULT, 6 CHARGING, 7 POWER_OFF.

**0x021 MB_STEER:** four signed 16-bit angles in 0.01°, limited to ±11,000 (±110°). The value 0x7FFF means hold: the steering motor is off and the worm gear keeps the angle.

**0x031–0x034 WB_STATUS**

| Byte | Content |
|---|---|
| 0–1 | wheel angle |
| 2–3 | steering supply current, mA |
| 4 | 12 V supply, 0.1 V |
| 5 | state: 0 BOOT, 1 HOLD, 2 MOVING, 3 AT_TARGET, 4 FROZEN, 5 FAULT, 6 NOT_CAL, 7 TEST |
| 6–7 | fault bits |

Fault bits: 0 angle sensor, 1 stall, 2 overcurrent, 3 undervoltage, 4 not calibrated, 5 soft limit, 6 current foldback, 7 overvoltage, 8 retry used, 9 test build, 10 stuck angle, 11 runaway, 12 current reading implausible.

**0x040 YB_INPUT:** yoke angle in 0.01°, accelerator 0–1000, brake 0–1000, three fault bits (accelerator, brake, angle sensor) and the yoke-board state.

## Timeouts

| Missing for 150 ms | Reaction |
|---|---|
| MB_STEER | The wheel board switches its motor off. The wheel keeps its angle |
| SET_CURRENT | Each motor controller brakes by itself: 20 A on F, L and R, 2 A on B |
| WB_STATUS, YB_INPUT or STATUS 1 | The main board brakes to a stop and latches a fault |
| MB_HEART | The yoke board turns the button light off and shows that the main board is lost |

Only MB_STEER resets the timer of a wheel board. A heartbeat without steering data does not keep a wheel moving.

If the main board sees a steering, heartbeat or motor command that it did not send, it stops the vehicle. Two commanders on one bus are a fault.
