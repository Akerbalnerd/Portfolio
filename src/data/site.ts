/**
 * Site-wide personal details. Edit these to make the site yours.
 */
export const site = {
  name: 'Ruzgar Kilicli',
  /** Shown under your name on the home page. */
  tagline: 'Engineering portfolio — mechanical design, PCBs & embedded systems',
  /** One or two sentences introducing yourself on the home page. */
  intro:
    'I design things that can be built: CAD models that get printed and machined, and circuit boards that get fabricated, soldered and programmed. Each folder below is a project — open one to explore the 3D models, PCB layouts and photos.',
  description: 'Engineering projects: 3D CAD models, PCB designs and build write-ups.',
  email: 'ruzgar.kilicli@outlook.com',
  github: 'https://github.com/Akerbalnerd',
  /** Full LinkedIn profile URL. Leave empty ('') to hide the link. */
  linkedin: '',
  /** Path inside /public. Replace public/resume.pdf with your own CV. */
  resume: 'resume.pdf',
  location: 'Your city, Country',
  /**
   * Which home-page view first-time visitors see: '2d' (folder grid) or '3d' (immersive cabinet).
   * A visitor's own choice from the 2D/3D toggle is remembered in a cookie and wins over this.
   */
  defaultView: '3d' as '2d' | '3d',
};

/** Build a URL that respects the configured base path (e.g. /Portfolio/). */
export function url(path = ''): string {
  const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
  return base + path.replace(/^\/+/, '');
}
