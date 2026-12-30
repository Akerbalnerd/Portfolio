/**
 * Site-wide personal details. Edit these to make the site yours.
 */
export const site = {
  name: 'Ruzgar Kilicli',
  /** Short description used for link previews of the About page. */
  tagline: 'Engineering portfolio: mechanical design, PCBs and embedded systems',
  /** One line under your name on the home page (2D view) saying who you are. */
  intro:
    "I'm in 11th grade at Juanita High School in Kirkland, Washington. I design circuit boards, CAD models and code, and then I actually build the thing.",
  description: 'Engineering projects: 3D CAD models, PCB designs and build write-ups.',
  email: 'ruzgar.kilicli@outlook.com',
  github: 'https://github.com/Akerbalnerd',
  /** Full LinkedIn profile URL. Leave empty ('') to hide the link. */
  linkedin: 'https://www.linkedin.com/in/ruzgar-kilicli-a84864337/',
  /** Path inside /public. Replace public/resume.pdf with your own CV. */
  resume: 'resume.pdf',
  location: 'Kirkland, Washington',
  /**
   * Which home-page view first-time visitors see: '2d' (folder grid) or '3d' (immersive cabinet).
   * A visitor's own choice from the 2D/3D toggle is remembered in a cookie and wins over this.
   */
  defaultView: '2d' as '2d' | '3d',
  /**
   * "Tools & skills" on the About page. One row per area.
   * Items that share the same `note` are shown together, followed by that note.
   * A tool links to any project that lists the same name in its `tools:` front-matter.
   */
  skills: [
    { area: 'CAD', items: [{ name: 'Onshape', note: 'primary tool' }, { name: 'OpenRocket' }] },
    { area: 'PCB design', items: [{ name: 'KiCad' }] },
    {
      area: '3D printing',
      items: [{ name: '3D printing', note: 'since I was 7, now on a Bambu Lab P1S' }],
    },
    {
      area: 'Microcontrollers',
      items: [
        { name: 'nRF54L15', note: 'designed into my own boards' },
        { name: 'RP2040', note: 'designed into my own boards' },
        { name: 'RP2350', note: 'e-bike controller' },
        { name: 'Raspberry Pi', note: 'since 4th grade' },
      ],
    },
    {
      area: 'Programming',
      items: [
        { name: 'Rust', note: 'most experienced' },
        { name: 'Swift', note: 'iOS apps with SwiftUI' },
        { name: 'Python', note: 'reading & working knowledge' },
        { name: 'Arduino', note: 'reading & working knowledge' },
        { name: 'C++', note: 'reading & working knowledge' },
      ],
    },
    { area: 'Biology', items: [{ name: 'Benchling', note: 'plasmid design' }] },
  ] as SkillArea[],
};

export interface SkillArea {
  area: string;
  items: { name: string; note?: string }[];
}

/** Build a URL that respects the configured base path (e.g. /Portfolio/). */
export function url(path = ''): string {
  const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
  return base + path.replace(/^\/+/, '');
}
