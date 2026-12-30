---
title: Tesla Model 3 Speedometer
date: '2026-12-12'
summary: A small screen that goes behind the steering wheel of a 2024 Tesla Model 3 and shows the speed, read live from the car's CAN bus by a Raspberry Pi. It's a work in progress and I'm testing it in the car.
color: '#475569'
tags:
- Embedded Systems
- Electronics
- Software
- Transportation
role: Solo project
status: Work in progress, testing in the car
tools:
- Raspberry Pi
- MCP2515
- Rust
cover: on-the-dash.jpg
photos:
  - file: on-the-dash.jpg
    caption: The speedometer in the car, reading 0.0 MPH while parked. The Pi and the CAN board are still out in the open on top of the dash.
    alt: A small screen reading 0.0 MPH on a white stand on the steering column, connected by a long ribbon cable to a Raspberry Pi and wiring on a white plate on top of the dash
  - file: before-the-stand.jpg
    caption: The same setup before the screen had a stand. The black cable on the left comes from the car, and the yellow and green twisted pair carries the CAN signal to the CAN board.
    alt: A small screen reading 0.0 MPH leaning on a car dashboard, with a Raspberry Pi, a blue CAN board, an inline fuse and loose wiring on the dash above it
  - file: first-car-test.jpg
    caption: An early test in the car, with only dashes on the screen because no speed was coming through. The blue board on the left is the MCP2515, and the small one at the top right is the light sensor.
    alt: A Raspberry Pi 4 wired to a blue MCP2515 board and a small light sensor on a car dashboard, above a screen showing dashes where the speed should be
  - file: wiring-it-up.jpg
    caption: The wiring outside of the car, with the Pi, the level shifters, the light sensor and the CAN board.
    alt: A Raspberry Pi 4 connected by a tangle of coloured jumper wires to level shifters in a purple holder, a light sensor and a blue CAN board
  - file: gauge-layout.png
    caption: The gauge layout, captured from the Pi while it was running on simulated speeds.
    alt: A black screen with a white arc gauge from 0 to 100, reading 32.0 MPH in the middle and 52 km/h in the corner, with LAYOUT and LOG buttons at the bottom
  - file: digits-layout.png
    caption: The big digits layout. Tapping the corner swaps MPH and km/h.
    alt: A black screen showing 7.6 MPH in large white seven-segment digits, with 12 km/h in grey in the corner
  - file: night-mode.png
    caption: Night mode, so it doesn't blind me when it's dark out.
    alt: The arc gauge drawn in dim red on a black screen, reading 33.9 MPH
  - file: log-labels.png
    caption: What comes up after tapping LOG, so I can label what I just did in the car.
    alt: A screen with four large buttons labelled Brake, Shift, Bump and Other, with the speed at the top left and Event 1 at the top right
  - file: pi-header-wiring.png
    caption: Where everything plugs into the Pi. The CAN board runs on 5 V, so all of its signals go through level shifters.
    alt: A wiring diagram of the Raspberry Pi 40-pin header, with labels for the light sensor, two level shifters and the MCP2515 CAN board
  - file: dash-scan.png
    caption: The LiDAR scan of the dash and steering column after it was cleaned up and levelled. Units are mm.
    alt: Four views of a 3D scan showing a flat dash surface in blue, the steering column in orange and pieces of the steering wheel rim
draft: false
---

**This project is a work in progress.** It runs in the car and shows the real speed, but I'm still testing it.

## Overview
This is a small speedometer for a 2024 Tesla Model 3 that goes behind the steering wheel. A **Raspberry Pi 4** reads the speed off the car's CAN bus (the network the computers in the car use to talk to each other) through an **MCP2515** CAN controller, and shows it on a 2.8 inch touchscreen.

## Why I'm building it
The main issue I have with this car is that there's no speedometer behind the steering wheel. The speed is on the center screen, and I'd much rather have it right in front of me. I already had the Pi, the CAN controller and the screen, so I decided to use those.

## How it works
The car has an OBD port under the dash that sends out the speed 100 times a second. The Pi picks that up and shows it to one decimal place, with the other unit greyed out in the corner. There's also a light sensor that dims the screen when it gets dark.

The software is written in **Rust**, and it draws straight to the screen without a desktop running underneath it. At first it took 18.4 seconds from getting power to showing a speed, and it's now down to about 10.9. Most of what's left is the Pi itself starting up.

The Pi is only there to listen. Anything it tries to send to the car gets blocked before it reaches the CAN controller.

## What went wrong
The first time I tested the CAN board, nothing responded. Then the screen went completely black too, which turned out to be the ribbon cable.

After that the CAN board responded, but the data coming back was garbled. I soldered a new ground wire directly from the Pi to the board, and the next test got through 1,000 messages with no errors.

Connecting to the car was confusing at first too. I started out with the Pi in listen-only mode, and all I got looked like noise and errors. It was actually real data. Nothing was acknowledging the car's messages, so it kept sending the same one over and over, more than 1,000 times a second. Once the CAN controller was allowed to acknowledge them, the errors stopped and the screen read 0.0 MPH, which is correct for a parked car.

## Reverse engineering the CAN protocol
I plan to use this to reverse engineer the car's CAN protocol. The Pi already logs every message it sees, and the screen has a LOG button that I can tap to mark when I brake or shift, so I can find that moment in the log later.

So far I have about 9 hours of logs, including an 8.7 mile drive. The port I'm using only sends four regular messages:

| ID | What's in it |
|---|---|
| `0x105` | Speed, power state, and a bit that says the car is about to go to sleep |
| `0x211` | Probably the airbag computer's status, I still have to test this |
| `0x322` | All zeros, even while driving |
| `0x482` | All zeros, even while driving |

That means the wipers, lights, brake and gear aren't on this port at all. To get those I need to connect to the car's main vehicle bus, and I'm still working out which pins that is on this car. Once I'm on it, I'm going to do one thing at a time, like running the wipers or holding the brake, and look for what changes in the log.

## Current status
It works in the car, and I'm testing it on real drives. I scanned the dash with my phone's LiDAR so I'd have something to design a mount around in Onshape. Right now the screen sits on a stand on the steering column, and the Pi and all of the wiring are still out in the open on top of the dash.
