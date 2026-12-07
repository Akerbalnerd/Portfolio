#!/usr/bin/env node
// Scaffold a new project folder:  npm run new-project -- my-project-slug "My Project Title"
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [slug, ...titleParts] = process.argv.slice(2);
if (!slug || !/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  console.error('Usage: npm run new-project -- <slug> ["Project title"]\n  slug: lowercase letters, numbers and dashes, e.g. robot-arm');
  process.exit(1);
}
const dir = join('projects', slug);
if (existsSync(dir)) {
  console.error(`${dir} already exists.`);
  process.exit(1);
}
const title = titleParts.join(' ') || slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
const palette = ['#2f8f5b', '#e07a2f', '#3d6fd8', '#c2410c', '#7c3aed', '#0e7490', '#be185d', '#a16207'];
const color = palette[Math.floor(Math.random() * palette.length)];
const today = new Date().toISOString().slice(0, 10);

for (const sub of ['cad', 'pcb', 'photos']) {
  mkdirSync(join(dir, sub), { recursive: true });
  writeFileSync(join(dir, sub, '.gitkeep'), '');
}
writeFileSync(
  join(dir, 'index.md'),
  `---
title: ${title}
date: ${today}
summary: One or two sentences describing the project — shown on the folder in the cabinet.
color: "${color}"
tags: []
role: Solo project
status: In progress
duration: 2 weeks
tools: []
# cover: hero.jpg
photos: []
# draft: true hides this project from the live site (it still shows in `npm run dev`).
draft: false
---

## Overview

What is it, and why did you build it?

## Design

Key decisions, constraints and trade-offs.

## What I learned
`,
);
console.log(`Created ${dir}/
  index.md   ← edit the write-up (it is published on push; set "draft: true" to hide it)
  cad/       ← put .step / .stp files here
  pcb/       ← put the board .step and the Gerbers (a .zip, or a gerbers/ folder) here
  photos/    ← put .jpg / .png / .webp photos here`);
