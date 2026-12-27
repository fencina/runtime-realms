import type { APIRoute } from 'astro';
import { loadSources } from '../../../data/episode.ts';

export const GET: APIRoute = async () => Response.json(await loadSources());
