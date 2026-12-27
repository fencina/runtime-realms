import type { APIRoute, GetStaticPaths } from 'astro';
import { SHEETS } from '../../art/sheets.ts';

export const getStaticPaths = (() =>
  Object.keys(SHEETS).map((sheet) => ({ params: { sheet } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) => {
  const draw = SHEETS[params['sheet'] ?? ''];
  if (!draw) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(draw().toPng()), { headers: { 'Content-Type': 'image/png' } });
};
