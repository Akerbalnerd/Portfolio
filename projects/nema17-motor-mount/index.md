---
title: NEMA 17 Motor Mount
date: 2026-01-22
summary: A stiff, 3D-printable right-angle bracket for NEMA 17 stepper motors with slotted base holes for belt tensioning.
color: "#e07a2f"
tags: [CAD, 3D Printing, Mechanical]
role: Design, prototyping, testing
status: In use on my desktop CNC
duration: 1 week
tools: [Onshape, PrusaSlicer, Calipers]
cover: printed-bracket.jpg
photos:
  - file: printed-bracket.jpg
    caption: Printed in PETG at 40% gyroid infill.
featured: true
---

## The problem

My desktop CNC needed a way to mount a NEMA 17 stepper so the drive belt could be tensioned without
re-drilling the frame.

## Design

- **Slotted base holes** give 7 mm of adjustment for belt tension.
- **Counterbored M3 holes** keep the screw heads flush with the motor face.
- **Triangular gussets** stop the face from flexing under belt load — the first version without them deflected
  almost 1 mm.

## Results

After three iterations the bracket holds the motor rigidly and prints in under two hours without supports.
