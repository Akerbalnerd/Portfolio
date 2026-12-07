# Engineering Portfolio

A static engineering portfolio laid out like a filing cabinet: each project is a coloured folder you can
flip through. Project pages render **3D CAD models**, **PCBs in 3D**, an **interactive Gerber layer
viewer**, a **photo gallery** and a written summary.

Live site: **https://engineering.windlabs.tech**

Built with [Astro](https://astro.build) and [Three.js](https://threejs.org). On every push to `main`, a GitHub
Actions workflow converts STEP files to compressed GLB models and Gerbers to SVG, builds the site, and
deploys it to GitHub Pages. Visitors' browsers never have to parse a STEP file.

> **New to editing the site?** Read the step-by-step tutorial in **[docs/CONFIGURING.md](docs/CONFIGURING.md)**.
> It covers your details, skills, résumé, projects, Onshape/KiCad exports, previewing and publishing.

---

## Adding a new project

1. **Scaffold the folder**

   ```bash
   npm run new-project -- my-project-slug "My Project Title"
   ```

   This creates the following (or you can make it by hand):

   ```
   projects/my-project-slug/
   ├── index.md        ← write-up + front-matter (published on push; `draft: true` hides it)
   ├── cad/            ← .step / .stp files, one 3D viewer each
   ├── pcb/            ← PCB STEP + Gerbers (see below)
   └── photos/         ← .jpg / .png / .webp / .avif photos
   ```

   Any folder you don't need can be deleted. A project with only photos and text is fine.

2. **Fill in `index.md`.** Front-matter fields:

   | Field      | Required | Example / notes |
   |------------|----------|-----------------|
   | `title`    | ✓ | `Line-Following Robot` |
   | `date`     | ✓ | `2026-03-14`. Used for sorting and display. |
   | `summary`  | ✓ | One or two sentences, shown on the folder and in link previews. |
   | `color`    |   | Folder colour, e.g. `"#2f8f5b"`. Text colour adapts automatically. |
   | `tags`     |   | `[PCB, CAD, Software]`. These become the filter chips on the home page. |
   | `role`, `status`, `duration` | | Short text shown in the project's fact sheet. |
   | `tools`    |   | `[Onshape, KiCad]`. Names matching `skills` in `site.ts` are linked from the About page. |
   | `cover`    |   | File name in `photos/` used on the folder. Defaults to the first photo. A name that doesn't match a photo fails the build (capitalisation and `.jpg`/`.jpeg` differences only warn). |
   | `photos`   |   | List of `{ file, caption, alt }` to order and caption photos. Unlisted photos still appear afterwards. |
   | `labels`   |   | Friendly names for files or boards: `{ "motor-mount.step": "Motor Mount", "main-board": "Main board" }` |
   | `links`    |   | `[{ label: "Source code", url: "https://github.com/..." }]` |
   | `order`    |   | Lower numbers come first. Projects without one are sorted newest first. |
   | `featured` |   | `true` to highlight. |
   | `draft`    |   | `true` hides the project from the live site (it still shows in `npm run dev`). Defaults to `false`. |

   Below the front-matter, write the project summary in Markdown (headings, lists, images, code, quotes).

3. **Add CAD models.** Drop `.step`/`.stp` files into `cad/`. Each one gets its own interactive viewer
   (orbit, zoom, edges, wireframe, fullscreen), shows its bounding box, and offers the original file
   for download.

4. **Add PCBs.** For a single board:

   ```
   pcb/
   ├── board.step         ← 3D model exported from KiCad / Altium / Fusion
   └── gerbers.zip        ← the zip you send to the fab   (or a gerbers/ folder of files)
   ```

   For several boards, use one subfolder per board: `pcb/main-board/…`, `pcb/sensor-board/…`.
   Each board gets a 3D view, top and bottom renders, and a per-layer viewer with toggles. Standard
   KiCad, Altium, Eagle and Protel file names (`.GTL`, `.GBL`, `-F_Cu.gbr`, `.drl`, …) are detected
   automatically.

5. **Add photos** to `photos/`. They are resized to responsive WebP at build time and open in a lightbox.

6. **Preview locally**, then push:

   ```bash
   npm run dev        # http://localhost:4321 (converts assets first)
   git add projects/my-project-slug
   git commit -m "Add my project"
   git push
   ```

   The **Deploy to GitHub Pages** workflow publishes it in a couple of minutes. You can follow it in the
   repository's *Actions* tab.

## Personal details, résumé and About page

- Name, email, location, GitHub, LinkedIn, the default home view and the About page's **Tools & skills**: `src/data/site.ts`. LinkedIn is hidden while
  `linkedin` is `''`; paste your profile URL there to show the link on the About page.
- Résumé: replace `public/resume.pdf` (keep the file name)
- About page bio text: `src/pages/about.astro`

## 2D / 3D home view

The home page is a filing cabinet that visitors can see in one of two ways:

- **3D** (the default): a full-screen cabinet drawer with almost no other UI. Flip through the project folders
  by dragging, with ← →, or with the pager at the bottom. Click the front folder, or the project title in the
  bottom-left, to open it. **About** and **Résumé** are cards standing on top of the cabinet. Each card is a
  real link, so it works with the keyboard and screen readers. A small **2D** button sits in the top-right
  corner.
- **2D**: a slim top bar (name · About · Résumé · **3D**), tag filters, and a grid of coloured project folders.

Project, About and Résumé pages have no top bar. Use the **× Title** button (top-left) or press **Escape**
to return to the cabinet, which reopens on the folder you came from.

- **Your default:** set `defaultView: '3d'` or `'2d'` in `src/data/site.ts`. First-time visitors see this.
- **Visitor's choice:** clicking the toggle saves a first-party cookie `eng_view=2d|3d` for one year
  (`Path=/`, `SameSite=Lax`, `Secure` over HTTPS). It is host-only, so it isn't shared with other
  subdomains. Returning visitors get their last choice.
- **One-off link override:** `?view=3d` or `?view=2d` in the URL wins for that page load but isn't saved.
- **Fallbacks:** browsers without WebGL always get 2D (the 3D button is disabled). With
  *prefers-reduced-motion*, a `'3d'` site default falls back to 2D. An explicit choice is still respected,
  with animations turned off.
- **Tag filters** are in the 2D view. The 3D view always shows every project.

Precedence: `?view=` → cookie → `defaultView`. The 3D code (`src/scripts/cabinet3d.ts`) is only downloaded
when the 3D view is shown. The desk cards are defined in `src/components/Cabinet.astro` (the `desk` list).

## Local development

Requires Node 20+.

```bash
npm install
npm run dev       # dev server with hot reload
npm run build     # convert assets + build static site into dist/
npm run preview   # serve the built site
npm run assets    # just re-run the STEP/Gerber conversion
```

Converted assets are cached in `.cache/assets` by file hash, so only changed files are reconverted.

## Domain and base path

The site is served at **engineering.windlabs.tech**, which is set by `public/CNAME`. `astro.config.mjs`
reads that file:

- **`public/CNAME` exists**: the site builds for the root of that domain.
- **`public/CNAME` deleted**: the site builds for `https://akerbalnerd.github.io/Portfolio/`.
- You can override either with the `SITE_URL` and `BASE_PATH` environment variables.

DNS setup (at your domain registrar): add a **CNAME** record `engineering` → `akerbalnerd.github.io`.
Then, in *Settings → Pages*, check that the custom domain shows `engineering.windlabs.tech` and tick
**Enforce HTTPS** once the certificate has been issued.

## Large files and limits

GitHub Pages sites should stay under 1 GB, and individual files in a normal Git repo must be under 100 MB.
Typical STEP files are fine. If you have very large assemblies:

- simplify them or export without hidden internal parts before committing, or
- use [Git LFS](https://git-lfs.com): run `git lfs install`, then uncomment the LFS lines in `.gitattributes`.
  The deploy workflow already checks out with LFS enabled.

The viewers load a compressed GLB that is usually 5–20× smaller than the STEP, and only when it scrolls
into view.

## Sample content

The three sample projects (`attiny-blinky-board`, `nema17-motor-mount`, `line-following-robot`) are
generated, permissively-usable placeholders that demonstrate every viewer. They have been removed from
`projects/`. To recreate them for testing, run the generators in `scripts/samples/`. The STEP generator needs Python with
[CadQuery](https://cadquery.readthedocs.io) (`pip install cadquery`):

```bash
python scripts/samples/make_sample_step.py
node scripts/samples/make-sample-gerbers.mjs
node scripts/samples/make-sample-photos.mjs
```
