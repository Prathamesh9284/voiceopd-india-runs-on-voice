import { AppError } from './errors';

export const ok = (data, status = 200) => Response.json(data, { status });

// Every route goes through this so errors always have one shape: { error: { code, message } }.
export function handle(fn) {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (err) {
      if (err instanceof AppError) {
        return Response.json({ error: { code: err.code, message: err.message } }, { status: err.status });
      }
      console.error('[voiceopd]', err);
      return Response.json({ error: { code: 'internal', message: 'Something went wrong. Please try again.' } }, { status: 500 });
    }
  };
}
