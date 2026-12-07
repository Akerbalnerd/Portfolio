"""Generates the sample STEP models used by the demo projects (released as CC0).

Requires CadQuery (`pip install cadquery`). Run from the repository root:

    python scripts/samples/make_sample_step.py
"""
import cadquery as cq

# ---------------------------------------------------------------------------
# 1. NEMA 17 motor mount bracket (CAD sample)
# ---------------------------------------------------------------------------
T = 5.0  # wall thickness
W = 56.0  # bracket width
face = (
    cq.Workplane("XZ")
    .rect(W, 50, centered=(True, False))
    .extrude(-T)
    .edges("|Y and >Z").fillet(6)
)
face = (
    face.faces("<Y").workplane(centerOption="CenterOfBoundBox")
    .center(0, 2)
    .hole(22.5)
    .faces("<Y").workplane(centerOption="CenterOfBoundBox")
    .center(0, 2)
    .rect(31, 31, forConstruction=True).vertices()
    .cboreHole(3.4, 6.5, 2.0)
)
base = (
    cq.Workplane("XY")
    .box(W, 42, T, centered=(True, False, False))
    .edges("|Z and >Y").fillet(6)
    .faces(">Z").workplane()
    .pushPoints([(-19, 30), (19, 30)])
    .slot2D(12, 5.5, 90).cutThruAll()
)
def gusset(x0):
    return cq.Workplane("YZ", origin=(x0, 0, 0)).polyline([(T, T), (T + 24, T), (T, T + 30)]).close().extrude(4)


gussets = gusset(W / 2 - 4).union(gusset(-W / 2))
bracket = base.union(face).union(gussets)
cq.exporters.export(bracket, "projects/nema17-motor-mount/cad/motor-mount.step")
print("wrote motor-mount.step")

# ---------------------------------------------------------------------------
# 2. ATtiny85 Blinky board (PCB sample) - matches scripts/samples/make-sample-gerbers.mjs
# ---------------------------------------------------------------------------
BW, BH, BR, BT = 50.0, 30.0, 2.0, 1.6
mount = [(3.5, 3.5), (46.5, 3.5), (3.5, 26.5), (46.5, 26.5)]
header = [(6, y) for y in (18.81, 16.27, 13.73, 11.19)]
vias = [(22.95, 19.4), (43, 10), (43, 20)]

board = (
    cq.Workplane("XY")
    .box(BW, BH, BT, centered=False)
    .edges("|Z").fillet(BR)
    .faces(">Z").workplane(origin=(0, 0, BT))
    .pushPoints(mount).hole(3.2)
    .pushPoints(header).hole(1.0)
    .pushPoints(vias).hole(0.4)
)

asm = cq.Assembly(name="attiny-blinky")
asm.add(board, name="pcb", color=cq.Color(0.10, 0.36, 0.16))

# Copper rings around mounting holes and header pads (top + bottom)
rings = cq.Workplane("XY")
for (x, y) in mount:
    for z in (BT, -0.035):
        rings = rings.union(cq.Workplane("XY").workplane(offset=z).center(x, y).circle(3).circle(1.6).extrude(0.035))
for i, (x, y) in enumerate(header):
    for z in (BT, -0.035):
        if i == 0:
            pad = cq.Workplane("XY").workplane(offset=z).center(x, y).rect(1.7, 1.7).circle(0.5).extrude(0.035)
        else:
            pad = cq.Workplane("XY").workplane(offset=z).center(x, y).circle(0.85).circle(0.5).extrude(0.035)
        rings = rings.union(pad)
asm.add(rings, name="copper", color=cq.Color(0.80, 0.60, 0.20))

# SOIC-8 ATtiny85
soic = cq.Workplane("XY").workplane(offset=BT + 0.1).center(22, 15).rect(3.9, 4.9).extrude(1.45).edges("|Z").chamfer(0.15)
asm.add(soic, name="U1", color=cq.Color(0.08, 0.08, 0.09))
leads = cq.Workplane("XY")
for i in range(4):
    y = 15 + 1.905 - i * 1.27
    for sx in (-1, 1):
        leads = leads.union(cq.Workplane("XY").workplane(offset=BT).center(22 + sx * 2.75, y).rect(1.2, 0.42).extrude(0.25))
        leads = leads.union(cq.Workplane("XY").workplane(offset=BT).center(22 + sx * 2.2, y).rect(0.3, 0.42).extrude(0.9))
asm.add(leads, name="U1-leads", color=cq.Color(0.75, 0.75, 0.78))


def chip(cx, cy, body_color, name, h=0.6):
    asm.add(cq.Workplane("XY").workplane(offset=BT).center(cx, cy).rect(1.3, 1.25).extrude(h),
            name=name, color=body_color)
    caps = cq.Workplane("XY")
    for sx in (-1, 1):
        caps = caps.union(cq.Workplane("XY").workplane(offset=BT).center(cx + sx * 0.8, cy).rect(0.4, 1.25).extrude(h))
    asm.add(caps, name=name + "-terminals", color=cq.Color(0.78, 0.78, 0.8))


chip(34, 20, cq.Color(0.1, 0.1, 0.1), "R1")
chip(34, 10, cq.Color(0.1, 0.1, 0.1), "R2")
chip(22, 21.3, cq.Color(0.72, 0.58, 0.40), "C1", h=0.8)
for name, cy in (("D1", 20), ("D2", 10)):
    asm.add(cq.Workplane("XY").workplane(offset=BT).center(40, cy).rect(2.0, 1.25).extrude(0.35),
            name=name + "-base", color=cq.Color(0.95, 0.95, 0.95))
    asm.add(cq.Workplane("XY").workplane(offset=BT + 0.35).center(40, cy).rect(1.4, 1.1).extrude(0.45),
            name=name, color=cq.Color(0.95, 0.15, 0.12))

# 1x4 pin header (plastic + gold pins)
plastic = cq.Workplane("XY").workplane(offset=BT).center(6, 15).rect(2.54, 10.16).extrude(2.5).edges("|Z").chamfer(0.3)
asm.add(plastic, name="J1", color=cq.Color(0.12, 0.12, 0.12))
pins = cq.Workplane("XY")
for (x, y) in header:
    pins = pins.union(cq.Workplane("XY").workplane(offset=-3.0).center(x, y).rect(0.64, 0.64).extrude(3.0 + BT + 8.5))
asm.add(pins, name="J1-pins", color=cq.Color(0.85, 0.68, 0.25))

asm.export("projects/attiny-blinky-board/pcb/attiny-blinky.step")
print("wrote attiny-blinky.step")
