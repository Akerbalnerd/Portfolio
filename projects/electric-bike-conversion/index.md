---
title: 'Pedal-by-Wire Electric Bike'
date: '2026-08-01'
summary: Converting a regular bicycle into an electric bike where the pedals drive a generator instead of a chain, with control electronics I designed myself.
color: '#c2410c'
tags:
- Electrical Engineering
- Embedded Systems
- Mechanical Design
- Transportation
role: Solo project
status: Waiting on battery for testing
tools:
- VESC
- RP2350
cover: MotorMountCloseUp.jpeg
photos:
  - file: MotorMountCloseUp.jpeg
    caption: The flipsky 7070 mounted behind the seat, with the RP2350 controller on perfboard taped to the frame for testing.
    alt: A dark blue bicycle with a black flipsky motor mounted under the saddle, colourful wires along the frame and a small green perfboard resting on the seat
  - file: SproketMount.jpeg
    caption: The sprocket mount on the rear hub, which the drive motor turns the wheel through.
    alt: A clear plastic ring mounted around the hub of a bicycle wheel, next to the cassette body
  - file: SideProfileForMounting.jpeg
    caption: Side profile of the rear end, which I used to work out where the motor mount could go.
    alt: Side view of the rear wheel and frame of a bicycle with a large black disc mounted on the rear hub
  - file: BikeWithoutTire.jpeg
    caption: Starting the teardown, rear wheel off.
    alt: A dark blue bicycle lying on a garage floor with its rear wheel removed and lying behind it
draft: false
order: 4
---

## Overview
I'm converting a normal bicycle into an electric bike, but not the usual way. The drive motor is a **flipsky 7070 BLDC outrunner** run by a **VESC**, and when it's finished there won't be a chain between the pedals and the wheel. Instead, the pedals will spin a second BLDC motor that works as a generator, and the controller reads that and decides how much power to send to the drive motor. That makes it **pedal-by-wire**, the same idea as fly-by-wire in airplanes.

## Why I'm building it
Part of it is that it's just a cool thing to have. But it also has real benefits. Hill climbs get a lot less tiring, since the controller can add power when you need it.

The bigger reason is safety. My dad got into a pretty bad biking accident and broke 7 bones (his clavicle and 6 ribs). Since the controller sits between the rider and the wheel, a pedal-by-wire system should be able to do some kind of stability assist, the same way fly-by-wire systems help keep an aircraft stable.

## The electronics
I designed all of the control circuitry myself. Right now the controller is an **RP2350** module on perfboard, which is good enough for testing. Once the design is proven, I'm going to design custom PCBs for the controller and for power management.

It will run off a **6S LiPo** battery.

## Current status
The motor, VESC and controller are ready, and I'm waiting on the LiPo battery to show up so I can start testing. Once it does, the first goal is getting the drive motor responding to the pedal generator, then tuning how that feels to ride.
