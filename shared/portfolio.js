import { z } from 'zod';

const text = (max = 200) => z.string().trim().max(max);
const url = z.string().trim().max(2000).refine(value => {
  if (!value) return true;
  if (value.startsWith('/assets/') && !value.includes('..')) return true;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}, 'Use an HTTPS URL or an existing /assets/ path');
const date = z.string().refine(value => !value || /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value, 'Use a valid date (YYYY-MM-DD)');

export const entrySchema = z.object({
  id: z.string().uuid(), title: text().min(1), subtitle: text(),
  description: text(5000), startDate: date, endDate: date,
  imageUrl: url, link: url,
}).strict().refine(item => !item.endDate || !item.startDate || item.endDate >= item.startDate,
  { message: 'End date must follow start date', path: ['endDate'] });

export const portfolioSchema = z.object({
  profile: z.object({
    name: text().min(1), headline: text(), description: text(5000),
    location: text(), birthDate: date, email: z.union([z.literal(''), z.email()]),
    imageUrl: url, resumeUrl: url, githubUrl: url, linkedinUrl: url,
    education: text(2000),
    skills: z.array(text(80).min(1)).max(50),
  }).strict(),
  projects: z.array(entrySchema).max(100),
  experience: z.array(entrySchema).max(100),
  achievements: z.array(entrySchema).max(100),
  hobbies: z.array(entrySchema).max(100),
}).strict().superRefine((data, ctx) => {
  for (const key of ['projects', 'experience', 'achievements', 'hobbies']) {
    const ids = data[key].map(item => item.id);
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: 'custom', path: [key], message: 'Duplicate entry IDs' });
  }
});

export const updateSchema = z.object({
  version: z.number().int().nonnegative(), content: portfolioSchema,
  deleteImageUrls: z.array(z.string().max(2000)).max(100).default([]),
}).strict();
