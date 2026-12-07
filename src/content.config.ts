import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({
    pattern: '*/index.md',
    base: './projects',
    generateId: ({ entry }) => entry.split('/')[0],
  }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    summary: z.string(),
    /** Folder colour, any CSS colour (hex recommended). */
    color: z.string().default('#c9a66b'),
    tags: z.array(z.string()).default([]),
    role: z.string().optional(),
    status: z.string().optional(),
    duration: z.string().optional(),
    tools: z.array(z.string()).default([]),
    /** File name inside photos/ used for the folder preview. Defaults to the first photo. */
    cover: z.string().optional(),
    /** Optional captions / ordering for photos. Photos not listed are still shown, after these. */
    photos: z.array(z.object({ file: z.string(), caption: z.string().optional(), alt: z.string().optional() })).default([]),
    /** Optional friendly names for CAD/PCB files, keyed by file or board folder name. */
    labels: z.record(z.string(), z.string()).default({}),
    links: z.array(z.object({ label: z.string(), url: z.string() })).default([]),
    featured: z.boolean().default(false),
    /** Lower numbers appear first. Projects without an order are sorted newest first. */
    order: z.number().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects };
