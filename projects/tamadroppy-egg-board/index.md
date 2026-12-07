---
title: Digital Egg Drop Circuit Board
date: 2026-08-12
summary: A custom 4-layer circuit board and revised housing for TamaDroppy, CNC Kitchen's open-source "digital egg" that measures the g-forces of an egg-drop challenge.
color: "#e3a72f"
tags: [PCB, CAD, Embedded]
role: PCB design, housing revision & firmware fix, building on CNC Kitchen's open-source design
status: Dropped!
duration: 2 weeks
tools: [KiCad, Onshape, Arduino, C++]
cover: board-render.jpg
photos:
  - file: board-render.jpg
    caption: KiCad 3D render of my board, with the XIAO nRF52840, ADXL375 accelerometer and microSD socket on a single 4-layer PCB.
    alt: 3D render of a small green circuit board with a microcontroller module, a microSD card socket and an accelerometer chip
labels:
  egg-housing-v5.step: Egg housing, revision V5
links:
  - label: My fork on GitHub
    url: https://github.com/Akerbalnerd/TamaDroppy
  - label: Original TamaDroppy by CNC Kitchen
    url: https://github.com/CNCKitchen/TamaDroppy
draft: false
---

## Overview

**TamaDroppy** is a "digital egg" for egg-drop challenges, created by **Stefan Hermann
([CNC Kitchen](https://github.com/CNCKitchen/TamaDroppy))**. Instead of a real egg, you drop a 3D-printed egg
that contains a high-g accelerometer. It records the peak impact, shows a face on a tiny OLED screen
(happy, crying, cracked…) depending on how hard it landed, and logs the data to an SD card. The original
concept, egg design and Arduino firmware are CNC Kitchen's work.

The original build wires several off-the-shelf breakout modules together inside the egg. I
[forked the project](https://github.com/Akerbalnerd/TamaDroppy) to make it easier to assemble. I designed a
small purpose-built circuit board that replaces most of that wiring, then adapted the housing and
firmware to match.

## My contributions

- **Custom PCB (KiCad).** A compact 4-layer board that carries the parts directly:
  - Seeed **XIAO nRF52840** microcontroller module, surface-mounted
  - **ADXL375** ±200 g accelerometer in its LGA-14 package, in place of a breakout board
  - **microSD socket** for data logging
  - push button and decoupling capacitors
  - 10 kΩ pull-up resistors
  - pin headers for the OLED display and other off-board parts
  - a mounting hole

  I took it from schematic to fabrication outputs: Gerbers and drill files for NextPCB, plus a STEP model of
  the assembled board.
- **Revised egg housing (Onshape).** I remodelled the egg shell (versions 4 and 5) to fit the new board.
- **Firmware fix.** I found that a `digitalWrite(SD_SCK, HIGH)` call after the SD card was initialised
  stopped the egg from writing to the card. Removing it fixed logging.
- **Bill of materials.** I rewrote the BOM around the new board, with specific DigiKey part numbers for
  each component.

## What I learned

When I first started this project, I thought it would be relatively easy, the code was already written and the wiring seemed simple enough to cram into a small and purpose built circuit board. I was wrong. I learned that even though this was a relatively easy project for my standards, it still came with a lot of challenges that I didn't expect and this taught me to not underestimate a project even if I already had all of the skills to get it done.

## Credits & license

The original TamaDroppy design, egg model and firmware are by Stefan Hermann (CNC Kitchen) and are licensed
under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). My board, housing revision and
changes are shared under the same license. The files on this page come from
[my fork](https://github.com/Akerbalnerd/TamaDroppy).
