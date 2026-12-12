---
title: 'Smart Ring: Audio Compression and Energy Use'
date: '2026-10-01'
summary: A smart ring that records voice notes, and a research project on whether compressing audio on the ring saves more battery than it costs.
color: '#3d6fd8'
tags:
- Research
- PCB
- Embedded Systems
- Electrical Engineering
role: Student researcher, mentored by Maya Doerr (UCLA EE PhD student)
status: Boards in hand, waiting on parts
tools:
- KiCad
- nRF54L15
cover: PhotoOfBoard.jpeg
photos:
  - file: PhotoOfBoard.jpeg
    caption: The redesigned bare board on my fingertip, with the QFN nRF54L15 footprint in the middle and 0402 pads all around it, ready for parts.
    alt: A tiny bare green circuit board balanced on a fingertip, with a square chip footprint in the center and many small component pads around it
draft: false
featured: true
order: 1
---

## Overview
I'm building a small smart ring that records audio, sends it to a phone for transcription, and turns your notes into reminders. The hard part about putting anything in a ring is the battery, there's barely any room for one, so the engineering question I'm working on is how to make the audio processing and the wireless link use as little energy as possible.

I'm doing this as a research project with my mentor Maya Doerr, an electrical engineering PhD student at UCLA.

## Research question
Does compressing audio on the ring before sending it over Bluetooth use less total energy than just sending the raw audio?

Compressing the audio means fewer bytes go over the radio, but the processor has to spend energy doing the compression. Smaller files don't automatically mean a longer battery life, so I want to actually measure where that trade-off lands instead of assuming it.

The starting model is:

`Energy savings = uncompressed transmission energy - (compression energy + compressed transmission energy)`

If that comes out positive, compression is worth it under those conditions. It's a simplified model, so the real measurements will need to include things like overhead and idle power too.

## The hardware
The ring is built around an **nRF54L15**, a tiny low-power Bluetooth microcontroller from Nordic.

My first version of the board did not go well. I designed it with way too much complexity: a BGA microcontroller, lots of microvias, and 0201 passives for almost everything (0201 parts are 0.6 × 0.3 mm). When I got it quoted it would've cost around $600 to manufacture, which wasn't happening.

So I redesigned it. The new board is slightly bigger, uses the QFN version of the microcontroller and 0402 passives instead, which means I can place all of the components by hand. My hands don't shake so this works out pretty well for me.

## Current status
The redesigned boards are in hand and the firmware is written. I'm waiting on the last parts from DigiKey, and then I can assemble the boards and start taking energy measurements.

The plan is to turn the results into a published research paper and most likely enter the project in the Washington State Science Fair.

## What I learned so far
This is the project I'm proudest of right now, and a lot of that is because of the redesign. The first board was a lesson in designing for what you can actually build and afford, not just what fits in the smallest space. A board that's technically impressive but costs $600 and needs a machine to assemble is worse than a slightly bigger one I can build at my own desk.

I also like that this question doesn't have one obvious answer. It mixes electronics, firmware, signal processing and physics, and the result depends on the hardware and how it's used.
