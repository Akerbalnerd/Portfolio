---
title: Line-Following Robot
date: 2025-10-05
summary: A small differential-drive robot that follows a taped track using an IR sensor array and a tuned PID controller.
color: "#3d6fd8"
tags: [Robotics, Software, Embedded]
role: Team of 3 — I wrote the control firmware
status: Competed at the school robotics fair
duration: 2 months
tools: [Arduino, C++, Python]
cover: robot-on-track.jpg
photos:
  - file: robot-on-track.jpg
    caption: Final run on the competition track.
---

## Overview

Our team built a line-following robot for the school robotics fair. I was responsible for the control
software: reading a five-channel IR sensor array, estimating the line position, and steering with a PID loop.

## Tuning the controller

I logged sensor data over serial and plotted it in Python to tune the gains. Adding a small derivative term
removed the oscillation on tight corners and cut our lap time by about 20%.

## Takeaways

Working on a team meant agreeing on interfaces early — we fixed the pin map and message format in the first
week so the hardware and software could progress in parallel.
