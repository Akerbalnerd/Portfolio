# Configuring your engineering site

This guide is for editing the site with **VS Code** and **GitHub**. You don't need to know web development.
Most changes involve editing one text file, saving it, and pushing it to GitHub. The site then rebuilds and
redeploys itself to **https://engineering.windlabs.tech** in about two minutes.

**Contents**

1. [One-time setup](#1-one-time-setup)
2. [Your details: `src/data/site.ts`](#2-your-details-srcdatasitets)
3. [Résumé and About text](#3-résumé-and-about-text)
4. [Projects: add, edit, remove](#4-projects-add-edit-remove)
5. [Exporting files from Onshape and KiCad](#5-exporting-files-from-onshape-and-kicad)
6. [Removing the sample projects](#6-removing-the-sample-projects)
7. [Previewing on your computer](#7-previewing-on-your-computer)
8. [Publishing: commit, push, check the deploy](#8-publishing-commit-push-check-the-deploy)
9. [Large files and Git LFS](#9-large-files-and-git-lfs)
10. [Custom domain](#10-custom-domain)
11. [Troubleshooting](#11-troubleshooting)

---

## 1. One-time setup

1. Install:
   - [Git](https://git-scm.com/downloads)
   - [Node.js](https://nodejs.org) version 20 or newer (the "LTS" download is fine)
   - [VS Code](https://code.visualstudio.com)
2. Get the code onto your computer. In VS Code, press <kbd>Ctrl/Cmd</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>, run
   **Git: Clone**, and paste `https://github.com/Akerbalnerd/Portfolio.git`. Choose a folder and open it when
   VS Code asks.
3. Open VS Code's terminal (**Terminal → New Terminal**) and run this once:

   ```bash
   npm install
   ```

4. Recommended: install the **Astro** extension in VS Code for syntax colouring of `.astro` files.

> Tip: for a quick one-file change, such as fixing a typo, you can also open the file on github.com, click
> the ✏️ pencil icon, edit it, and click **Commit changes**. The site redeploys the same way.

---

## 2. Your details: `src/data/site.ts`

Almost all personal settings live in **`src/data/site.ts`**. Open it, change the text between the quotes,
and save. Keep the quotes and the trailing commas.

| Setting | What it does | Current value |
|---|---|---|
| `name` | Your name. It appears in the top bar, the 3D cabinet, page titles and the About heading. | `'Ruzgar Kilicli'` |
| `email` | Email shown on the About page. | `'ruzgar.kilicli@outlook.com'` |
| `location` | Shown under "Get in touch" on the About page. | `'Kirkland, Washington'` |
| `github` | Link to your GitHub profile. | `'https://github.com/Akerbalnerd'` |
| `linkedin` | LinkedIn profile URL. **Leave as `''` to hide the link.** | `''` (hidden) |
| `resume` | File name of your résumé inside `public/`. | `'resume.pdf'` |
| `description` | Short description used by search engines and link previews. | |
| `defaultView` | What first-time visitors see on the home page: `'3d'` (the cabinet) or `'2d'` (the folder grid). | `'3d'` |
| `skills` | The **Tools & skills** list on the About page (see below). | |

> Your location also appears on the placeholder `public/resume.pdf`. When you replace that file with your
> real résumé (section 3), the résumé's own text is what counts.

### Showing your LinkedIn

When your profile is ready, paste its full URL:

```ts
linkedin: 'https://www.linkedin.com/in/your-profile-name',
```

The LinkedIn link then appears on the About page. To hide it again, set it back to `''`.

### Default 2D or 3D view

`defaultView` only affects visitors who haven't chosen a view yet. When someone clicks the **2D / 3D**
button, their choice is saved in a cookie on their browser and wins over this setting. Visitors whose
browsers can't show 3D, or who have "reduce motion" turned on, get 2D automatically. Adding `?view=2d` or
`?view=3d` to the end of any home-page link forces that view for that visit.

### Tools & skills

`skills` is a list of areas, and each area has a list of items. An item can have an optional `note`.

```ts
skills: [
  { area: 'CAD', items: [{ name: 'Onshape', note: 'primary tool' }] },
  { area: 'PCB design', items: [{ name: 'KiCad' }] },
  {
    area: 'Programming',
    items: [
      { name: 'Rust', note: 'most experienced' },
      { name: 'Python', note: 'reading & working knowledge' },
      { name: 'Arduino', note: 'reading & working knowledge' },
      { name: 'C++', note: 'reading & working knowledge' },
    ],
  },
],
```

- Items next to each other with the **same note** are shown on one line, for example
  "Python · Arduino · C++ — reading & working knowledge".
- To add a new area, copy one `{ area: …, items: [ … ] },` line and edit it.
- If a project lists the same tool name in its `tools:` front-matter (see section 4), the About page adds a
  "Used in …" link to that project automatically. Capitals and spaces don't matter: `KiCad` matches `kicad`.

---

## 3. Résumé and About text

**Résumé.** Export your CV as a PDF and name it **`resume.pdf`**. Drag it into the **`public/`** folder in
VS Code and replace the existing file. Visitors can view it on the Résumé page and download it from About.
The current `resume.pdf` is a placeholder, so replace it before sharing the site.

**About text.** Open **`src/pages/about.astro`**. The bio is ordinary text between `<p>` and `</p>` tags
under the heading. Edit the sentences and leave the tags in place. Delete the italic paragraph that starts
with *"Replace this text with your own story…"* once you have written yours. Good topics for admissions
readers: what got you into engineering, what you want to study, and the project you're proudest of.

**About / Résumé cards in 3D mode.** These cards sit on top of the cabinet. They are defined in the `desk`
list in `src/components/Cabinet.astro`. You normally don't need to change them.

---

## 4. Projects: add, edit, remove

Each project is one folder inside **`projects/`**:

```
projects/robot-arm/
├── index.md     ← title, colour, tags, and the write-up
├── cad/         ← CAD models (.step / .stp)
├── pcb/         ← PCB 3D model (.step) + Gerbers
└── photos/      ← .jpg / .jpeg / .png / .webp / .avif
```

The folder name (here `robot-arm`) becomes the web address: `engineering.windlabs.tech/projects/robot-arm/`.
Use lowercase letters, numbers and dashes only.

### Adding a project

**Option A: with the helper command (recommended).** In the VS Code terminal:

```bash
npm run new-project -- robot-arm "Robot Arm"
```

This creates the folder structure above with a starter `index.md` and a random folder colour.
It is published as soon as you push. To keep a project hidden while you work on it, set `draft: true`.

> ⚠️ **`draft: true` hides the project from the live site**, even though it still shows in `npm run dev`.
> If a pushed project doesn't appear, check this first.

The empty `.gitkeep` files inside `cad/`, `pcb/` and `photos/` only exist so Git keeps the empty folders.
You can leave them or delete them. Delete any folder you don't need.

**Option B: by hand.** Make a new folder in `projects/`. Copy an existing project's `index.md` into it and
edit it. Create the `cad/`, `pcb/` and `photos/` folders you need.

### `index.md`: the settings block (front-matter)

The top of `index.md`, between the two `---` lines, holds the project's settings:

```yaml
---
title: Robot Arm
date: 2026-11-02
summary: A 4-axis desktop robot arm with a custom motor-driver PCB and Rust firmware.
color: "#3d6fd8"
tags: [CAD, PCB, Software]
role: Solo project — design, electronics and firmware
status: In progress
duration: 3 months
tools: [Onshape, KiCad, Rust]
cover: arm-front.jpg
photos:
  - file: arm-front.jpg
    caption: The assembled arm on my desk.
    alt: Black 3D-printed robot arm holding a pen
labels:
  base.step: Base and turntable
  driver-board: Motor driver board
links:
  - label: Firmware source
    url: https://github.com/Akerbalnerd/robot-arm
order: 1
draft: false
---
```

| Field | Required? | Notes |
|---|---|---|
| `title` | yes | Shown on the folder and the project page. |
| `date` | yes | `YYYY-MM-DD`. Projects are sorted newest first. |
| `summary` | yes | One or two sentences. Shown on the folder and in link previews. |
| `color` | no | Folder colour as a hex code in quotes, e.g. `"#e07a2f"`. Any colour works; the text colour adjusts automatically. |
| `tags` | no | Filter chips in the 2D view, e.g. `[CAD, PCB, Software]`. `CAD` and `PCB` are added automatically when the folder contains those files. |
| `role`, `status`, `duration` | no | Short facts shown at the top of the project page. |
| `tools` | no | Software and equipment used. Names that match your `skills` link from the About page. |
| `cover` | no | Which photo (file name in `photos/`) to show on the folder. Defaults to the first photo. Must match a real file name **including the extension**: `ReadyToGo.jpeg` is not `ReadyToGo.jpg`. |
| `photos` | no | Order, captions and alt text (a description for screen readers) for photos. Photos you don't list still appear afterwards. |
| `labels` | no | Friendlier names for CAD files or PCB board folders. Without one, the file name is used. |
| `links` | no | Extra buttons, e.g. source code or a video. |
| `order` | no | Lower numbers appear first. Overrides date sorting. |
| `featured` | no | `true` to highlight the project. |
| `draft` | no | `true` hides the project from the live site. It still shows in local preview. |

**Folder colours that work well:**

| Colour | Hex code |
|---|---|
| Green | `#2f8f5b` |
| Orange | `#e07a2f` |
| Blue | `#3d6fd8` |
| Rust | `#c2410c` |
| Purple | `#7c3aed` |
| Teal | `#0e7490` |
| Pink | `#be185d` |
| Mustard | `#a16207` |

Give each project its own colour so the cabinet looks varied.

### `index.md`: the write-up

Everything below the second `---` is the write-up, in [Markdown](https://www.markdownguide.org/basic-syntax/):

```markdown
## Overview
What it is and why you built it.

## Design
- Key decisions, constraints, trade-offs
- **Bold** and *italic* work, as do [links](https://example.com)

## What I learned
```

Keep it short and concrete. Admissions readers skim, so headings and short paragraphs help.

### CAD models: `cad/`

Put one or more `.step` / `.stp` files in `cad/`. Any file name works, even Onshape's default
`Part Studio 1 (1).step`, but give it a friendly name with `labels:` (e.g. `"Part Studio 1 (1).step": Airframe`)
or rename the file. Each file gets its own interactive 3D viewer, with
rotate, zoom, edges, wireframe, fullscreen and a download button. They are converted to a lightweight web
format automatically when the site builds.

### PCBs: `pcb/`

For **one board**:

```
pcb/
├── my-board.step     ← 3D model of the assembled board
└── gerbers.zip       ← the same zip you send to the fab (or a folder named gerbers/)
```

For **several boards**, make one subfolder per board:

```
pcb/
├── driver-board/
│   ├── driver-board.step
│   └── gerbers.zip
└── sensor-board/
    ├── sensor-board.step
    └── gerbers/ …
```

Each board gets a 3D view, top and bottom renders, and a layer viewer with on/off toggles for each layer.
Standard KiCad file names (`-F_Cu.gbr`, `-B_Mask.gbr`, `-Edge_Cuts.gbr`, `.drl`, …) are recognised
automatically. So are the usual Altium/Protel names (`.GTL`, `.GBL`, …). You can include just the STEP,
just the Gerbers, or both.

### Photos: `photos/`

Drop `.jpg`, `.jpeg`, `.png`, `.webp` or `.avif` files into `photos/`. They are resized and compressed
automatically and open full-screen when clicked. Phone photos are fine. iPhone **HEIC** photos are not
supported: export them as JPEG first (on Mac: open in Preview → **File → Export → JPEG**).

### Editing a project

Edit its `index.md`, or add, replace or delete files in its folders. Then publish (section 8).

### Removing a project

Delete its folder in `projects/` (right-click → **Delete** in VS Code), then publish.
To hide it without deleting, set `draft: true` instead.

---

## 5. Exporting files from Onshape and KiCad

### Onshape → STEP (CAD models)

1. Open your document. Right-click the **Part Studio** tab (or an **Assembly** tab) at the bottom.
   To export a single part, right-click it in the **Parts** list instead.
2. Choose **Export…**
3. Set **Format** to **STEP**. Leave the other options at their defaults.
4. Click **Export**. The file downloads. Move it into `projects/<your-project>/cad/`.
5. Optional: give it a friendly name in `labels:` in `index.md`.

> Keep exports simple. Remove hidden internal parts and hardware you don't need to show (lots of screws
> make big files). Most single parts are well under 5 MB.

### KiCad → STEP (3D board)

1. Open the board in the **PCB Editor**.
2. **File → Export → STEP…**
3. Tick **Ignore virtual components**. Tick **Substitute similarly named models** if it's offered.
   Leave the origin at its default.
4. Click **Export** and save it into `projects/<your-project>/pcb/` (or the board's subfolder).
5. Components without a 3D model in KiCad won't appear in the export. Assign footprint 3D models in
   KiCad if you want the board fully populated.

### KiCad → Gerbers (layer viewer)

1. In the PCB Editor: **File → Fabrication Outputs → Gerbers (.gbr)…**
2. Choose an output folder, e.g. a temporary `gerbers` folder on your desktop.
3. Under **Include Layers**, tick at least:
   - `F.Cu`, `B.Cu` (plus inner copper layers if you have them)
   - `F.Paste`, `B.Paste`
   - `F.Silkscreen`, `B.Silkscreen`
   - `F.Mask`, `B.Mask`
   - `Edge.Cuts` (**required**: it gives the board its outline)
4. Leave **Use Protel filename extensions** either way. Both work.
5. Click **Plot**.
6. In the same dialog, click **Generate Drill Files…**:
   - Format: **Excellon**
   - Untick *Use alternate drill mode*
   - Click **Generate Drill File**
7. Zip the folder: on Mac, right-click → **Compress**; on Windows, right-click → **Send to → Compressed
   folder**. This is the same zip you'd upload to JLCPCB/PCBWay.
8. Put the zip in `projects/<your-project>/pcb/` (or a board subfolder). Alternatively, put the loose
   files in a folder named `gerbers/` there.

---

## 6. Removing the sample projects

✅ **Already done.** The site originally shipped with three made-up sample projects
(`attiny-blinky-board`, `nema17-motor-mount`, `line-following-robot`), and they have been deleted.

If sample projects ever reappear (for example after re-running the generators in `scripts/samples/`),
delete their folders in `projects/` and publish. Nothing else needs to change.

---

## 7. Previewing on your computer

In the VS Code terminal:

```bash
npm install        # first time, or after pulling changes to package.json
npm run dev
```

Open **http://localhost:4321** in your browser. Pages reload automatically as you save. Drafts are
visible locally, so you can check a project before publishing it. The first run converts all STEP and
Gerber files, which can take a minute. Later runs only convert files that have changed. Press
<kbd>Ctrl</kbd>+<kbd>C</kbd> in the terminal to stop.

To test the exact production build:

```bash
npm run build
npm run preview
```

---

## 8. Publishing: commit, push, check the deploy

Publishing is just "push to `main`".

**In VS Code (no commands):**

1. Click the **Source Control** icon in the left sidebar (the branching icon).
2. Review the changed files. Click a file to see the changes.
3. Type a message such as `Add robot arm project` in the box at the top.
4. Click **Commit** (if asked to stage all changes, choose **Yes**), then **Sync Changes** / **Push**.

**Or in the terminal:**

```bash
git add -A
git commit -m "Add robot arm project"
git push
```

**Check the deploy:**

1. Open https://github.com/Akerbalnerd/Portfolio/actions.
2. The newest **Deploy to GitHub Pages** run shows a yellow dot while it runs (about 2 minutes), then
   ✅ or ❌.
3. With ✅, refresh https://engineering.windlabs.tech. If you still see the old version, force-refresh
   (<kbd>Ctrl/Cmd</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd>).
4. With ❌, click the run, then the red step, to read the error (see [Troubleshooting](#11-troubleshooting)).
   The live site keeps the last working version until a deploy succeeds.

You can re-run a deploy at any time from the Actions tab: **Deploy to GitHub Pages → Run workflow**.

---

## 9. Large files and Git LFS

GitHub rejects any single file over **100 MB** and warns above 50 MB. The whole site should stay under
about **1 GB**. Typical STEP files (1–20 MB) and Gerber zips (< 1 MB) are fine as they are. Visitors
download a compressed version that's usually 5–20× smaller.

If you have very large assemblies:

1. **Make the file smaller first:** export a single sub-assembly, remove fasteners and hidden parts, or
   export just the visible bodies.
2. **Or use Git LFS** (Large File Storage), which stores big files outside normal Git history. Install it
   from [git-lfs.com](https://git-lfs.com), then run:

   ```bash
   git lfs install
   ```

   Open **`.gitattributes`** and remove the `# ` at the start of the two `filter=lfs` lines. Then add,
   commit and push as normal. The deploy already supports LFS. GitHub's free LFS quota is limited, so only
   use it when needed.

Photos are compressed automatically, but very large originals (over 20 MB each) slow down the build.
Export them at around 3000 px on the long side.

---

## 10. Custom domain

The site is served at **engineering.windlabs.tech**. Three things make that work:

1. The file **`public/CNAME`** contains `engineering.windlabs.tech`. The build also uses it to set the site
   address.
2. At your domain registrar, a DNS **CNAME** record: `engineering` → `akerbalnerd.github.io`.
3. In the repo's **Settings → Pages**, the custom domain is set and **Enforce HTTPS** is ticked.

To **change** the domain, edit `public/CNAME`, update the DNS record, and update the custom-domain box in
Settings → Pages. A new HTTPS certificate can take from a few minutes to an hour. If it seems stuck, clear
the custom-domain box, save, then enter it again to retrigger it.

To **go back** to `https://akerbalnerd.github.io/Portfolio/`, delete `public/CNAME` and clear the custom
domain in Settings → Pages. The site adjusts its links automatically.

---

## 11. Troubleshooting

### My project doesn't show up

Work through these in order:

1. **`draft: true`?** Open the project's `index.md`. If it says `draft: true`, change it to `draft: false`,
   save, commit and push. Drafts appear in `npm run dev` but **never** on the live site. The deploy log
   says `skipped because it has "draft: true"` when this happens.
2. **Did the deploy succeed?** Check the Actions tab (section 8). A ❌ means the site wasn't updated. Open
   the run and read the red step.
3. **Is the file named exactly `index.md`** and directly inside `projects/<your-project>/`, not inside
   another subfolder?
4. **Is the cover or a listed photo misspelled?** `cover:` and `photos: - file:` must match a file in
   `photos/` exactly, including `.jpg` vs `.jpeg`. A name that matches nothing stops the build with an
   error like `cover "X.jpg" was not found … Available: …`. That error lists the real names to copy from.
   Small differences in capitalisation or `.jpg`/`.jpeg` are accepted with a warning.
5. **Old page cached?** Force-refresh (<kbd>Ctrl/Cmd</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd>).

### Other problems

| Problem | Fix |
|---|---|
| Deploy ❌ with an error naming an `index.md` field, e.g. `title` or `date` | A required field is missing or badly formatted. `title`, `date` (`YYYY-MM-DD`) and `summary` must exist. Text containing a `:` must be in quotes. Lists use `[A, B]`. |
| *"YAMLException"* / *"bad indentation"* | Front-matter uses spaces, not tabs, and nested lines (like `- file:` under `photos:`) must line up exactly. Compare with a sample project. |
| 3D viewer says *"Could not load this model"*, or a model is missing | Make sure the file ends in `.step` or `.stp` and is in `cad/` or `pcb/`. Re-export from Onshape/KiCad. Very complex assemblies can fail to convert; try exporting fewer parts. The Actions log shows `[assets] FAILED …` with the file name. |
| Gerber viewer is blank or the board has no outline | Make sure `Edge.Cuts` was included in the Gerber plot, and that the zip contains the Gerber files directly (not a zip inside a zip). |
| Photo missing | HEIC isn't supported, so convert it to JPEG. Make sure it's inside `photos/`. |
| Build ❌ with *"cover … was not found"* or *"photos[].file … was not found"* | The name in `index.md` doesn't match a file in `photos/`. Copy the exact name from the *Available:* list in the error. |
| `npm run dev` says *"command not found"* or fails | Install Node 20+ and run `npm install` in the project folder first. |
| `git push` is rejected (*"fetch first"*) | Someone (or an edit on github.com) changed the repo. Run `git pull`, then `git push` again. In VS Code, use **Sync Changes**. |
| Site shows the old version | Wait for the Actions run to finish, then force-refresh. |
| The home page shows 2D even though `defaultView` is `'3d'` | You (or that browser) chose 2D earlier, and the cookie remembers it. Click **3D**, or add `?view=3d` to the address. Browsers without WebGL or with "reduce motion" on also get 2D. |
| HTTPS warning after changing the domain | Wait up to an hour for GitHub to issue a certificate, then tick **Enforce HTTPS** in Settings → Pages. |

Still stuck? Open the failed run in the **Actions** tab. The red step's log almost always names the file and
line that caused the problem.
