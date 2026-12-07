---
title: ATtiny85 Blinky Board
date: 2026-03-14
summary: A compact two-layer PCB that blinks two LEDs from an ATtiny85 — my first board taken all the way from schematic to fabrication files.
color: "#2f8f5b"
tags: [PCB, Electronics, Embedded]
role: Solo project — schematic, layout, firmware
status: Fabricated & tested
duration: 3 weeks
tools: [KiCad, AVR-GCC, Multimeter]
cover: board-photo.jpg
photos:
  - file: board-photo.jpg
    caption: The assembled board running the alternating-blink firmware.
  - file: layout-review.jpg
    caption: Reviewing the routing before sending the Gerbers to the fab.
featured: true
---

## Overview

The Blinky board is a 50 × 30 mm, two-layer PCB built around an **ATtiny85** microcontroller in a SOIC-8
package. Two 0805 LEDs are driven from `PB0` and `PB1` through current-limiting resistors, and a 4-pin header
exposes power, reset and a spare I/O pin for programming.

## Design goals

- Keep everything on the top layer except a single ground return on the bottom.
- Use only hand-solderable 0805 passives.
- Four M3 mounting holes so the board can be bolted into later projects.

## What I learned

Laying this out taught me how much the **placement** of parts decides how clean the routing can be. The
first version needed six vias; after moving the decoupling capacitor next to `VCC` it needed only three.

> The 3D model below is the exported STEP of the assembled board, and the layer viewer is rendered directly
> from the Gerber files that were sent for fabrication.
