# Talk to an AI avatar

A 3D avatar you can have a spoken conversation with, in the browser. It uses
[`avatoon`](https://github.com/khaledalam/avatoon) for the avatar and live
lip-sync, and the
[OpenAI Realtime API](https://developers.openai.com/api/docs/guides/realtime)
for the voice.

## Run it

```bash
npx degit khaledalam/avatoon/examples/voice-agent my-avatar
cd my-avatar
npm install
npm run dev
```

- **Mirror my voice** works straight away: the avatar lip-syncs to your
  microphone. The audio never leaves your browser.
- **Talk to the AI** needs an [OpenAI API key](https://platform.openai.com/api-keys).
  Copy `.env.example` to `.env`, add your key and restart. OpenAI charges your
  account for each conversation.

## How it works

The part that makes the avatar talk is one prop:

```jsx
<Avatoon glbUrl="/avatar.glb" audioStream={stream} />
```

- `src/voice.ts` gets the `stream`, from your microphone or from OpenAI over
  WebRTC.
- `server.ts` adds a small `/session` endpoint to the dev server, so your API key
  never reaches the browser.

To use another voice service, return its `MediaStream` from `voice.ts`.

## Before you deploy

The `/session` endpoint only exists in `npm run dev`. To put this online, move it
to your own backend and add sign-in and rate limits. Otherwise anyone who finds
the page can start conversations on your account.
