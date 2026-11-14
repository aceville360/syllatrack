# AI assistant

The curriculum assistant now talks to any **OpenAI-compatible chat completions**
endpoint instead of the old Hostinger proxy.

## Configuration

```env
OPENAI_API_KEY=sk-...
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
OPENAI_TEMPERATURE=0.4
OPENAI_MAX_TOKENS=1400
```

`OPENAI_BASE_URL` can point at OpenAI, Azure OpenAI-compatible gateways,
OpenRouter, Groq or a local compatible server. `OPENAI_MODEL` must be a model
that endpoint exposes.

Without `OPENAI_API_KEY`, the chat returns a clear configuration error instead
of calling a provider.

## Request flow

1. The authenticated teacher sends text and optional images to
   `POST /hcgi/api/integrated-ai/stream`.
2. The API loads the teacher's recent history from `_integratedAiMessages`.
3. Images are signed PocketBase file URLs and sent as OpenAI `image_url` blocks.
4. The API calls `{OPENAI_BASE_URL}/chat/completions` with `stream: true`.
5. Provider deltas are translated into SyllaTrack's existing SSE events:
   `content`, `reasoning`, `usage`, `completed` or `error`.
6. The assistant reply is written back to `_integratedAiMessages` for the next
   turn.

The browser chat and the homework generator keep their current contract; only
the provider changed.

## Prompting

`apps/api/src/constants/prompts.js` contains a generic SyllaTrack prompt for the
Uganda National Curriculum. It instructs the model to:

- reference subject, topic, subtopic and learning objectives;
- avoid inventing curriculum codes, statistics or learner data;
- keep learner data out of generated materials;
- return homework in the exact `TITLE / LEARNING OBJECTIVES / QUESTIONS /
  ANSWER KEY` format used by the homework importer.

The old `generate_image` tool instruction was removed because the default
OpenAI-compatible text models do not expose that tool. Image **input** still
works; image generation is not part of this phase.

## Privacy and limits

- Chat history is stored per teacher in PocketBase and sent to the configured
  provider for each turn.
- Images are uploaded to PocketBase and fetched through signed URLs.
- The existing rate limit is 10 AI requests per minute per client.
- No learner records are automatically attached to the prompt; teachers must
  supply context explicitly.
