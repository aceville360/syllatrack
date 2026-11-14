import { PassThrough } from 'node:stream';
import logger from '../utils/logger.js';
import pocketbaseClient from '../utils/pocketbaseClient.js';
import {
  getHistory,
  saveMessages,
  signImageReference,
} from './integrated-ai.js';

const SSEEventType = Object.freeze({
  Content: 'content',
  Reasoning: 'reasoning',
  Usage: 'usage',
  Error: 'error',
  Completed: 'completed',
});

const sendEvent = (stream, type, data) => {
  stream.write(`data: ${JSON.stringify({ type, data })}\n\n`);
};

const baseUrl = () =>
  (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');

export const isAiConfigured = () => Boolean(process.env.OPENAI_API_KEY);

function openAiContent({ text, images = [] }) {
  if (!images.length) return text || '';
  return [
    ...(text ? [{ type: 'text', text }] : []),
    ...images.map((url) => ({ type: 'image_url', image_url: { url } })),
  ];
}

/**
 * Converts the stored SyllaTrack history into OpenAI-compatible chat messages.
 * Tool rows are flattened to their textual result because the assistant no
 * longer exposes the old image-generation tool.
 */
export function buildChatMessages({ systemPrompt, history, userMessage, fileToken }) {
  const messages = [{ role: 'system', content: systemPrompt }];

  for (const entry of history) {
    if (entry.role === 'user') {
      messages.push({
        role: 'user',
        content: openAiContent({
          text: entry.content,
          images: (entry.images || []).map((url) => signImageReference(url, fileToken)),
        }),
      });
      continue;
    }

    if (entry.role === 'assistant' && entry.content) {
      messages.push({ role: 'assistant', content: entry.content });
      continue;
    }

    if (entry.role === 'tool' && entry.content) {
      messages.push({
        role: 'assistant',
        content: `Tool result: ${entry.content}`,
      });
    }
  }

  const text = userMessage
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('\n');
  const images = userMessage
    .filter((block) => block.type === 'image')
    .map((block) => signImageReference(block.image, fileToken));

  messages.push({
    role: 'user',
    content: openAiContent({ text, images }),
  });

  return messages;
}

async function readOpenAiSse({ response, stream, assistant }) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split('\n\n');
    buffer = events.pop() || '';

    for (const block of events) {
      const dataLine = block
        .split('\n')
        .find((line) => line.startsWith('data:'));
      if (!dataLine) continue;

      const payload = dataLine.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;

      let parsed;
      try {
        parsed = JSON.parse(payload);
      } catch {
        continue;
      }

      const delta = parsed.choices?.[0]?.delta || {};
      if (typeof delta.content === 'string' && delta.content) {
        assistant.content += delta.content;
        sendEvent(stream, SSEEventType.Content, { content: delta.content });
      }
      const reasoning = delta.reasoning_content || delta.reasoning;
      if (typeof reasoning === 'string' && reasoning) {
        assistant.reasoning += reasoning;
        sendEvent(stream, SSEEventType.Reasoning, { content: reasoning });
      }
      if (parsed.usage) {
        sendEvent(stream, SSEEventType.Usage, parsed.usage);
      }
    }
  }
}

/**
 * Streams an OpenAI-compatible chat completion to the browser using the
 * existing SyllaTrack SSE event protocol.
 *
 * @param {{ userId: string, systemPrompt: string, userMessage: Array<{type: string, text?: string, image?: string}> }} params
 * @returns {Promise<import('node:stream').Readable>}
 */
export async function stream({ userId, systemPrompt, userMessage }) {
  if (!isAiConfigured()) {
    throw new Error('The AI assistant is not configured. Set OPENAI_API_KEY.');
  }

  const fileToken = await pocketbaseClient.files.getToken();
  const history = await getHistory({ userId, fileToken });
  const messages = buildChatMessages({ systemPrompt, history, userMessage, fileToken });
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const temperature = Number(process.env.OPENAI_TEMPERATURE || 0.4);
  const maxTokens = Number(process.env.OPENAI_MAX_TOKENS || 1400);

  const response = await fetch(`${baseUrl()}/chat/completions`, {
    method: 'POST',
    headers: {
      Accept: 'text/event-stream',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      messages,
      stream: true,
      temperature,
      max_tokens: maxTokens,
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`AI provider returned ${response.status}: ${body.slice(0, 500)}`);
  }

  const stream = new PassThrough();
  const assistant = { content: '', reasoning: '' };

  readOpenAiSse({ response, stream, assistant })
    .then(async () => {
      try {
        await saveMessages({
          userId,
          messages: [
            { role: 'user', content: userMessage },
            {
              role: 'assistant',
              content: assistant.content
                ? [{ type: 'content', data: { content: assistant.content } }]
                : [],
            },
          ],
        });
      } catch (error) {
        logger.error('Failed to save AI message history', error);
      }
      sendEvent(stream, SSEEventType.Completed, { content: '[COMPLETED]' });
      stream.end();
    })
    .catch((error) => {
      logger.error('AI stream failed', error);
      sendEvent(stream, SSEEventType.Error, { content: error.message });
      stream.end();
    });

  return stream;
}

export default stream;
