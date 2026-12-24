import type { IncomingMessage } from 'node:http';
import type { Plugin } from 'vite';

const INSTRUCTIONS =
  'You are Avatoon, a friendly 3D avatar who loves to chat. Keep replies to one or two short, natural sentences. Reply in the language the user speaks.';

async function readBody(req: IncomingMessage, limit = 64 * 1024) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > limit) throw new Error('Request too large');
  }
  return body;
}

/**
 * Adds `POST /session` to the dev server. It swaps the browser's WebRTC offer
 * for OpenAI's answer, so the API key stays on the server.
 *
 * Local demo only: before deploying this, add your own sign-in and rate limits,
 * or anyone could start conversations on your account.
 */
export function openAiSession(env: Record<string, string>): Plugin {
  return {
    name: 'openai-session',
    configureServer(server) {
      server.middlewares.use('/session', async (req, res) => {
        const reply = (status: number, text: string) => {
          res.statusCode = status;
          res.end(text);
        };

        if (req.method !== 'POST') return reply(405, 'Use POST');
        // Stop other websites from spending your credits through localhost.
        const { origin = '', host = '' } = req.headers;
        const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
        if (!isLocal || origin !== `http://${host}`) {
          return reply(403, 'Open this demo at http://localhost');
        }
        if (!env.OPENAI_API_KEY) {
          return reply(
            503,
            'No API key found. Copy .env.example to .env, add your OPENAI_API_KEY and restart.'
          );
        }

        try {
          const form = new FormData();
          form.set('sdp', await readBody(req));
          form.set(
            'session',
            JSON.stringify({
              type: 'realtime',
              model: env.OPENAI_REALTIME_MODEL || 'gpt-realtime-2.1',
              instructions: INSTRUCTIONS,
              audio: {
                output: { voice: env.OPENAI_REALTIME_VOICE || 'marin' },
              },
            })
          );
          const answer = await fetch(
            'https://api.openai.com/v1/realtime/calls',
            {
              method: 'POST',
              headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}` },
              body: form,
            }
          );
          const text = await answer.text();
          if (!answer.ok) {
            console.error(`OpenAI error ${answer.status}:`, text);
            return reply(
              502,
              `OpenAI refused the request (${answer.status}). See the terminal for details.`
            );
          }
          res.setHeader('Content-Type', 'application/sdp');
          reply(200, text);
        } catch (error) {
          console.error('Could not start the session:', error);
          reply(502, 'Could not reach OpenAI. See the terminal for details.');
        }
      });
    },
  };
}
