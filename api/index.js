// Vercel serverless funksiyasi: barcha so‘rovlar shu yerga keladi va saytning serveriga uzatiladi.
import worker from '../dist/server/index.js';

function forward(request) {
  const url = new URL(request.url);
  const path = url.searchParams.get('__p');
  if (path !== null) { url.searchParams.delete('__p'); url.pathname = path || '/'; }
  return worker.fetch(new Request(url, { method: request.method, headers: request.headers }));
}

export function GET(request) { return forward(request); }
export function HEAD(request) { return forward(request); }
