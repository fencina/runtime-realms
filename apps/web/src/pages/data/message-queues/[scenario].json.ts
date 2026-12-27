import { EXPERIMENTS } from '@runtime-realms/episode-message-queues/story/experiments.ts';
import type { APIRoute } from 'astro';
import { loadTrace } from '../../../data/episode.ts';

export const getStaticPaths = () => EXPERIMENTS.map(({ id }) => ({ params: { scenario: id } }));

export const GET: APIRoute<never, { scenario: string }> = async ({ params }) =>
  Response.json(await loadTrace(params.scenario));
