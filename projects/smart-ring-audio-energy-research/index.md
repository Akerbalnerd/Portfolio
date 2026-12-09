---
title: 'Smart Ring: Audio Compression and Energy Use'
date: '2026-12-08'
summary: Investigating whether compressing audio on a small wearable device saves more energy in transmission than it costs in computation.
color: '#3d6fd8'
tags:
- Research
- Embedded Systems
- Electrical Engineering
- AI
role: Student researcher, working with a mentor
status: Research in progress
draft: false
featured: true
order: 1
---

## Overview
I am exploring how a small wearable audio recorder could send recordings to a phone for transcription and turn notes into reminders. The engineering problem I am focusing on is how to make audio processing and wireless communication more energy-efficient on a device with a limited battery.

## Research question
Does compressing audio on the device before wireless transmission reduce total energy consumption compared with sending uncompressed audio?

Compression can reduce the amount of data a device needs to transmit, but the processor also consumes energy while compressing it. I want to determine when that trade-off is worthwhile rather than assume that smaller files always mean lower power consumption.

## Planned experimental approach
I plan to compare compressed and uncompressed audio under controlled conditions, keeping the input audio and test setup consistent. The comparison should account for energy used by processing and transmission, the amount of data sent, and any changes in audio quality or latency.

The initial model is:

`Energy savings = uncompressed transmission energy - (compression energy + compressed transmission energy)`

A positive value would indicate a benefit for compression under those conditions. This simplified model will need to be checked against actual measurements, including relevant overhead and idle power.

## Current status
I am working with a research mentor on the project. The experimental results and conclusions are not yet reported here. I hope to develop the work into a research paper and science-fair project.

## Why it interests me
I like that this question has no obvious universal answer. It combines electronics, software, signal processing and physics, and the result depends on the hardware and the way it is used.

*Portfolio documentation date: December 2026. Original project dates will be added when confirmed.*
