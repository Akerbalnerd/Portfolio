/**
 * Site-wide personal details. Edit these to make the site yours.
 */
export const site = {
  name: 'Akerbalnerd',
  /** Shown under your name on the home page. */
  tagline: 'Engineering portfolio — mechanical design, PCBs & embedded systems',
  /** One or two sentences introducing yourself on the home page. */
  intro:
    'I design things that can be built: CAD models that get printed and machined, and circuit boards that get fabricated, soldered and programmed. Each folder below is a project — open one to explore the 3D models, PCB layouts and photos.',
  description: 'Engineering projects: 3D CAD models, PCB designs and build write-ups.',
  email: 'you@example.com',
  github: 'https://github.com/Akerbalnerd',
  linkedin: 'https://www.linkedin.com/in/your-profile',
  /** Path inside /public. Replace public/resume.pdf with your own CV. */
  resume: 'resume.pdf',
  location: 'Your city, Country',
};

/** Build a URL that respects the configured base path (e.g. /Portfolio/). */
export function url(path = ''): string {
  const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
  return base + path.replace(/^\/+/, '');
}
