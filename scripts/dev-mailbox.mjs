#!/usr/bin/env node
// A tiny SMTP sink for local development. PocketBase sends password-reset and
// one-time-code emails here; each message is written to .dev-mailbox/ and
// summarised on stdout, so the reset link / code can be copied without a real
// mail provider.
//
// Usage: node scripts/dev-mailbox.mjs [--port 1025] [--dir .dev-mailbox]
//
// Not for production: no TLS, no authentication, no delivery.

import net from 'node:net';
import { mkdir, appendFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const args = process.argv.slice(2);
const argValue = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : fallback;
};

const PORT = Number(argValue('--port', process.env.MAILBOX_PORT || '1025'));
const DIR = path.resolve(argValue('--dir', process.env.MAILBOX_DIR || '.dev-mailbox'));

const pad = (value) => String(value).padStart(2, '0');
const stamp = () => {
  const date = new Date();
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(
    date.getHours()
  )}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
};

function decodeQuotedPrintable(input) {
  const bytes = [];
  const text = input.replace(/=\r?\n/g, '');
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(text.slice(i + 1, i + 3))) {
      bytes.push(parseInt(text.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(text.charCodeAt(i));
    }
  }
  return Buffer.from(bytes).toString('utf8');
}

function parseHeaders(headerBlock) {
  const headers = {};
  let currentKey = '';
  headerBlock.split(/\r?\n/).forEach((line) => {
    if (/^\s/.test(line) && currentKey) {
      headers[currentKey] += ` ${line.trim()}`;
      return;
    }
    const match = line.match(/^([^:]+):\s*(.*)$/);
    if (match) {
      currentKey = match[1].toLowerCase();
      headers[currentKey] = match[2];
    }
  });
  return headers;
}

function decodeEntityBody(body, headers) {
  const encoding = (headers['content-transfer-encoding'] || '').toLowerCase();
  if (encoding.includes('base64')) {
    return Buffer.from(body.replace(/\s+/g, ''), 'base64').toString('utf8');
  }
  if (encoding.includes('quoted-printable')) {
    return decodeQuotedPrintable(body);
  }
  return body;
}

function collectEntity(raw, buckets) {
  const splitIndex = raw.search(/\r?\n\r?\n/);
  const headerBlock = splitIndex >= 0 ? raw.slice(0, splitIndex) : raw;
  const body = splitIndex >= 0 ? raw.slice(splitIndex).replace(/^\r?\n\r?\n/, '') : '';
  const headers = parseHeaders(headerBlock);
  const contentType = headers['content-type'] || 'text/plain';

  if (contentType.toLowerCase().includes('multipart/')) {
    const boundary = contentType.match(/boundary="?([^";]+)"?/i)?.[1];
    if (!boundary) return;
    body
      .split(`--${boundary}`)
      .forEach((part) => {
        const trimmed = part.replace(/^\r?\n/, '');
        if (!trimmed.trim() || trimmed.startsWith('--')) return;
        collectEntity(trimmed, buckets);
      });
    return;
  }

  const decoded = decodeEntityBody(body, headers);
  if (contentType.toLowerCase().includes('text/html')) buckets.html.push(decoded);
  else buckets.plain.push(decoded);
}

function htmlToText(html) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'");
}

function decodeSubject(raw) {
  const value = raw.replace(/^\s+|\s+$/g, '');
  return value.replace(/=\?utf-8\?([qb])\?([^?]*)\?=/gi, (_match, encoding, payload) => {
    try {
      if (encoding.toLowerCase() === 'b') {
        return Buffer.from(payload, 'base64').toString('utf8');
      }
      return decodeQuotedPrintable(payload.replace(/_/g, ' '));
    } catch {
      return payload;
    }
  });
}

function parseMessage(raw) {
  const buckets = { plain: [], html: [] };
  collectEntity(raw, buckets);

  const headers = parseHeaders(raw.split(/\r?\n\r?\n/)[0] || '');
  const plainText = buckets.plain.join('\n\n');
  const htmlText = buckets.html.join('\n\n');
  const text = (plainText || htmlToText(htmlText))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const links = [
    ...new Set(
      (plainText.match(/https?:\/\/[^\s"'<>)\]]+/g) || []).concat(
        htmlText.match(/https?:\/\/[^\s"'<>]+/g) || []
      )
    ),
  ];
  const codes = [...new Set(text.match(/\b\d{6}\b/g) || [])];

  return {
    to: headers.to || '',
    from: headers.from || '',
    subject: decodeSubject(headers.subject || '(no subject)'),
    date: headers.date || new Date().toUTCString(),
    text,
    html: htmlText,
    links,
    codes,
  };
}

async function storeMessage(raw) {
  const message = parseMessage(raw);
  await mkdir(DIR, { recursive: true });
  const base = `${stamp()}-${Math.random().toString(36).slice(2, 8)}`;
  const emlPath = path.join(DIR, `${base}.eml`);
  await writeFile(emlPath, raw);
  await writeFile(path.join(DIR, `${base}.txt`), message.text);

  const entry = {
    at: new Date().toISOString(),
    to: message.to,
    from: message.from,
    subject: message.subject,
    links: message.links,
    codes: message.codes,
    file: emlPath,
  };
  await appendFile(path.join(DIR, 'index.jsonl'), `${JSON.stringify(entry)}\n`);

  console.log(
    `[mailbox] To: ${message.to} | ${message.subject}` +
      (message.codes.length ? ` | code: ${message.codes.join(', ')}` : '') +
      (message.links.length ? ` | ${message.links[0]}` : '')
  );
  console.log(`[mailbox] saved ${base}.eml`);

  return message;
}

const server = net.createServer((socket) => {
  let buffer = '';
  let inData = false;
  let dataLines = [];

  socket.setEncoding('utf8');
  socket.write('220 SyllaTrack dev mailbox\r\n');

  const handleLine = async (line) => {
    if (inData) {
      if (line === '.') {
        inData = false;
        try {
          await storeMessage(dataLines.join('\r\n'));
          socket.write('250 2.0.0 Message accepted\r\n');
        } catch (error) {
          console.error('[mailbox] failed to store message:', error);
          socket.write('451 4.3.0 Local error\r\n');
        }
        dataLines = [];
        return;
      }
      dataLines.push(line.startsWith('..') ? line.slice(1) : line);
      return;
    }

    const [command = ''] = line.split(/\s+/);
    const verb = command.toUpperCase();

    switch (verb) {
      case 'HELO':
        socket.write('250 SyllaTrack dev mailbox\r\n');
        break;
      case 'EHLO':
        socket.write('250-SyllaTrack dev mailbox\r\n250-8BITMIME\r\n250 OK\r\n');
        break;
      case 'MAIL':
      case 'RCPT':
      case 'RSET':
      case 'NOOP':
        socket.write('250 OK\r\n');
        break;
      case 'DATA':
        inData = true;
        dataLines = [];
        socket.write('354 End data with <CR><LF>.<CR><LF>\r\n');
        break;
      case 'STARTTLS':
        socket.write('502 5.5.1 STARTTLS not supported\r\n');
        break;
      case 'QUIT':
        socket.write('221 2.0.0 Bye\r\n');
        socket.end();
        break;
      case 'AUTH':
        socket.write('502 5.5.1 Authentication not supported\r\n');
        break;
      default:
        socket.write('250 OK\r\n');
        break;
    }
  };

  socket.on('data', (chunk) => {
    buffer += chunk;
    let index = buffer.indexOf('\r\n');
    while (index >= 0) {
      const line = buffer.slice(0, index);
      buffer = buffer.slice(index + 2);
      handleLine(line);
      index = buffer.indexOf('\r\n');
    }
  });

  socket.on('error', (error) => {
    console.error('[mailbox] socket error:', error.message);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`SyllaTrack dev mailbox listening on 127.0.0.1:${PORT}`);
  console.log(`Messages are written to ${DIR}`);
});

process.on('SIGINT', () => server.close(() => process.exit(0)));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
