---
title: 'TSA Fashion Design: Custom Wearable Electronics'
date: '2025-09-01'
summary: Custom RP2040 boards I designed for a TSA fashion design entry, driving audio and LEDs in a jacket and servos that lifted parts of the pants.
color: '#be185d'
tags:
- PCB
- Electronics
- Embedded
role: Electronics and PCB design
status: Competed
tools:
- KiCad
- RP2040
cover: AudioLEDBoard.jpeg
photos:
  - file: AudioLEDBoard.jpeg
    caption: The finished "Suit Control" board for the jacket, which runs the audio and the LEDs. The chicken on the silkscreen is necessary.
    alt: A hand holding a square green circuit board labelled TSA FD26 Suit Control, with a USB-C port, a microSD slot and a chicken drawn on the silkscreen
  - file: BoardTests(PaperAndPlastic).jpeg
    caption: Before ordering, I printed the layouts on paper to check their size and fit.
    alt: Paper printouts of two circuit board layouts in red, a large square one and a small strip, held in a hand
  - file: PlacingComponents.jpeg
    caption: Placing components by hand with tweezers.
    alt: A hand using tweezers to place small components on a green circuit board in low light
  - file: ReadyToFixProblems.jpeg
    caption: Clamped in the vise, ready to fix problems.
    alt: The Suit Control circuit board held in a vise with tweezers and a hobby knife resting on it
  - file: SelectedFootprintWasWrong.jpeg
    caption: I picked the wrong footprint for one of the parts, so I had to bodge it in with wires.
    alt: Close-up of a circuit board where a small black component has been rewired with thin bodge wires to a white connector
  - file: ButtonBoard.jpeg
    caption: A small button board for controlling the outfit.
    alt: A small green circuit board with four blue push buttons and five coloured wires soldered to its edge
  - file: ServoBoardInHousing.jpeg
    caption: The servo controller in its 3D-printed housing, with connectors for each servo.
    alt: A green 3D-printed box with five white wire connectors, a red LED and a button on its face, held in a hand
  - file: ServoMount.jpeg
    caption: One of the servos in its 3D-printed mount for the pants.
    alt: A small servo motor seated in a green 3D-printed mount
  - file: UnderglowLights.jpeg
    caption: The LEDs glowing green out of the jacket sleeve.
    alt: A hand held out with green light shining from inside a black jacket sleeve
labels:
  jacket-suit-control: Suit Control board and button board (jacket)
  pants-servo-control: Servo Breakout board (pants)
draft: false
---

## Overview
For the TSA Fashion Design event, our team made an outfit with electronics built into it, and I was in charge of the electronics. Instead of using off-the-shelf boards, I designed multiple custom **RP2040** based microcontroller boards for it.

## The boards
- **Audio and LED controller** for the jacket, which played sound off a microSD card and ran the lights.
- **Servo controller** for the pants, which drove the servos that lifted parts of the pants. This one uses a Seeed Studio XIAO RP2040 module instead of a bare RP2040 chip. It lives in a 3D-printed housing with a connector for each servo, and I printed mounts for the servos too.
- **A button board** for controlling the outfit while it was being worn.

## Why custom boards
Electronics in clothing have to be small, light and survive being moved around and worn, so a breadboard or a pile of jumper wires wasn't really an option. Designing my own boards meant I could make each one just do its job and fit where it needed to go.

## The hardest part
The audio driver was definitely the hardest part. I'd never designed one before, and even though I used an IC for it, it was still very difficult. I also accidentally made it harder for myself by putting it on the board last. It needed 5V, and the only place I could get that was right next to the power regulator, so I had to cram everything in there even though I finished with a large empty space on the rest of the board.

Audio next to a power regulator can pick up noise, so I kept the driver as isolated as I could and used an LDO instead of a buck converter, so there was less noise to begin with. The speakers weren't great anyway, because they had to fit inside a jacket and we got them for pretty cheap, but it sounded fine.

## What went wrong
Before ordering the boards I printed the layouts on paper to check that everything would fit, but a paper printout doesn't catch everything. I'd picked the wrong footprint for one of the parts, so when the boards showed up it didn't fit, and I had to bodge it in with wires to make it work. Now I check every footprint against the datasheet before I order anything.

## What I learned
Putting electronics in something that people wear is a completely different problem from a desktop project. Everything bends, moves and gets bumped, so I had to think a lot more about where the boards and wires go and how they're held in place.
