# Architecture

## Signal path

```mermaid
flowchart LR
  Y[Yoke board<br>yoke angle, two levers] -->|YB_INPUT 50 Hz| M[Main board<br>mode, wheel angles, current]
  M -->|MB_STEER 50 Hz| W[4 wheel boards<br>angle control at 1 kHz]
  M -->|SET_CURRENT 50 Hz| V[4 motor controllers<br>current control]
  W --> S[12 V steering motors]
  S --> A[Wheel angle] -->|AS5047P| W
  V --> H[36 V hub motors]
  W -->|WB_STATUS| M
  V -->|STATUS| M
```

The yoke has no mechanical link to the wheels. Every 20 ms the main board reads the newest messages, runs the state machine, calculates four wheel angles and one motor current, and sends six messages.

Each wheel board closes its own angle loop. The angle sensor sits on the lower side of the board, above a magnet on the axis of the spindle.

## Power path

```mermaid
flowchart LR
  B[Battery 36 V 432 Wh<br>with management system] --> F[40 A fuse] --> SW[Power switch<br>soft start] --> BUS((Bus))
  BUS --> V[4 motor controllers]
  BUS --> C[12 V converter]
  BUS --- R[Clamp 45 V<br>2.7 Ω]
  C --> WB[4 wheel boards]
  C --> MB[Main board, yoke, lights]
  MB -->|hold loop| SW
  CH[Charger 42 V] --> D[Diode] --> B
```

The power switch is on only while its control loop is closed. The start button closes the loop first. Then the hold circuit of the main board keeps it closed.

## Driving modes

The modes are separate. They change at standstill with a short press of the button.

| Mode | F | B | L | R | Motion |
|---|---|---|---|---|---|
| Drive | atan(0.240 κ) | atan(−0.216 κ) | 0° | 0° | forward, steered by the yoke |
| Turn | 90° | 90° | 0° | 0° | rotation about the vehicle centre |
| Sideways | 90° | 90° | 90° | 90° | left or right, heading unchanged |
| Parked | 45° | 45° | −45° | −45° | none, wheels in an X |

Angles are relative to the vehicle, counter-clockwise from above. κ is the curvature of the path in 1/m. F, L, B and R are the front, left, rear and right wheel.

In Drive the front and rear wheels steer in opposite directions around the axis of the side wheels. Full yoke asks for κ = 2.0 1/m. The main board limits κ to a_lat / v², with a lateral acceleration of 0.4 m/s².

## Wheel angles without slip rings

The cable of the hub motor winds in a drum, so a wheel cannot turn without end. Any direction can also be reached by turning the wheel 180° the other way and reversing the motor. The main board picks the solution inside ±110°.

Each wheel unit is mounted at its own angle φ on the platform: F 110.00°, L 203.01°, B 290.00°, R 16.99°. The angle sent to the wheel is θ − φ, or θ − φ + 180° with the motor reversed.

| Mode | F | L | B | R |
|---|---|---|---|---|
| Drive, straight | +70.00° (−) | −23.01° (−) | +70.00° (+) | −16.99° (+) |
| Turn | −20.00° (+) | −23.01° (−) | −20.00° (−) | −16.99° (+) |
| Sideways | −20.00° (+) | +66.99° (−) | −20.00° (−) | +73.01° (+) |
| Parked | −65.00° (+) | −68.01° (−) | −65.00° (−) | −61.99° (+) |

The sign in brackets is the motor direction. [simulation/steering](../simulation/steering) calculates this table.

## Pin maps

Both boards carry the same ESP32-S3-DevKitC-1 module on sockets.

| GPIO | Main board | Wheel board |
|---|---|---|
| 1 | bus voltage | bridge current A |
| 2 | clamp voltage | bridge current B |
| 4 | clamp active | 12 V supply |
| 5 | clamp test | bridge enable |
| 6 | power hold | bridge input A |
| 7 | button | bridge input B |
| 8 | charger present | CAN TX |
| 9 | spare | CAN RX |
| 10 | lights | sensor CS |
| 11, 12 | I²C | sensor MOSI, clock |
| 13 | CAN TX | sensor MISO |
| 14 | CAN RX | position switch 1 |
| 15 | status LED | position switch 2 |
| 16 | spare | position switch 4 |

The position switches tell a wheel board where it is: F, L, B or R. All four boards and wheel units are identical.
