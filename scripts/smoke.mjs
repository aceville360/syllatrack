#!/usr/bin/env node
// Dependency-free smoke test: drives a headless Chrome over CDP, signs in with a
// seeded account, walks the main pages, records console errors and screenshots.
//
// Usage:
//   node scripts/smoke.mjs [--base http://127.0.0.1:3000] [--out docs/screenshots]
//
// The dev servers (vite + PocketBase) must already be running.

import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const argValue = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : fallback;
};

const BASE_URL = argValue('--base', 'http://127.0.0.1:3000');
const OUT_DIR = path.resolve(argValue('--out', 'docs/screenshots'));
const EMAIL = argValue('--email', 'director@sankara.ug');
const PASSWORD = argValue('--password', 'admin123');
const CHROME =
  process.env.CHROME_PATH ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const DEBUG_PORT = Number(argValue('--port', '9333'));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class Cdp {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 0;
    this.pending = new Map();
    this.listeners = new Map();
    this.errors = [];
  }

  async open() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });

    this.ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result);
        return;
      }

      if (message.method === 'Runtime.exceptionThrown') {
        this.errors.push(
          message.params.exceptionDetails?.exception?.description ||
            message.params.exceptionDetails?.text ||
            'Unknown exception'
        );
      }
      if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
        this.errors.push(
          message.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' ')
        );
      }

      const handlers = this.listeners.get(message.method) || [];
      handlers.forEach((handler) => handler(message.params));
    });
  }

  send(method, params = {}) {
    const id = ++this.nextId;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP timeout: ${method}`));
        }
      }, 30000);
    });
  }

  async evaluate(expression) {
    const { result, exceptionDetails } = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails) {
      throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    }
    return result.value;
  }

  close() {
    this.ws.close();
  }
}

async function waitForDevtools() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
      if (response.ok) return;
    } catch {
      // Chrome is still starting.
    }
    await sleep(250);
  }
  throw new Error('Chrome DevTools endpoint did not start');
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const profileDir = await mkdtemp(path.join(tmpdir(), 'syllatrack-smoke-'));

  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      // Required for Chrome to start inside the agent sandbox.
      '--no-sandbox',
      '--disable-dev-shm-usage',
      `--remote-debugging-port=${DEBUG_PORT}`,
      `--user-data-dir=${profileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--hide-scrollbars',
      '--window-size=1440,1000',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  const cleanup = () => {
    try {
      chrome.kill('SIGKILL');
    } catch {
      // Already gone.
    }
  };
  process.on('exit', cleanup);

  try {
    await waitForDevtools();

    const target = await fetch(
      `http://127.0.0.1:${DEBUG_PORT}/json/new?${encodeURIComponent(`${BASE_URL}/login`)}`,
      { method: 'PUT' }
    ).then((response) => response.json());

    const cdp = new Cdp(target.webSocketDebuggerUrl);
    await cdp.open();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: false,
    });

    await sleep(2500);

    const loginResult = await cdp.evaluate(`(() => {
      const setValue = (selector, value) => {
        const element = document.querySelector(selector);
        if (!element) return false;
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(element, value);
        element.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      };
      const email = setValue('#email', ${JSON.stringify(EMAIL)});
      const password = setValue('#password', ${JSON.stringify(PASSWORD)});
      const form = document.querySelector('form');
      if (form) form.requestSubmit();
      return { email, password, submitted: Boolean(form) };
    })()`);
    console.log('login form:', loginResult);

    await sleep(4000);

    // A user linked to more than one school gets a workspace picker first.
    const pickedSchool = await cdp.evaluate(`(() => {
      const button = Array.from(document.querySelectorAll('button'))
        .find((entry) => entry.textContent.includes('Sankara'));
      if (!button) return false;
      button.click();
      return true;
    })()`);
    if (pickedSchool) {
      console.log('workspace picker: selected Sankara');
      await sleep(4000);
    }

    const afterLogin = await cdp.evaluate('location.pathname');
    console.log('after login:', afterLogin);

    const pages = [
      ['dashboard', '/dashboard'],
      ['students', '/students'],
      ['curriculum-overview', '/curriculum-overview'],
      ['timetable', '/timetable'],
      ['attendance', '/attendance'],
      ['lesson-log', '/lesson-log'],
      ['assessments', '/assessments'],
      ['homework', '/homework'],
      ['alerts', '/alerts'],
      ['staff', '/staff'],
      ['parent-links', '/parent-links'],
      ['announcements', '/announcements'],
      ['analytics', '/analytics'],
      ['reports', '/reports'],
      ['mastery', '/mastery'],
      ['report-cards', '/report-cards'],
    ];

    for (const [name, route] of pages) {
      await cdp.send('Page.navigate', { url: `${BASE_URL}${route}` });
      await sleep(2600);

      const info = await cdp.evaluate(`(() => ({
        path: location.pathname,
        title: document.title,
        heading: document.querySelector('h1')?.textContent?.trim() || '',
        bodyText: document.body.innerText.slice(0, 400),
      }))()`);
      console.log(`\n== ${name} -> ${info.path} | ${info.heading}`);

      const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
      await writeFile(path.join(OUT_DIR, `${name}.png`), Buffer.from(data, 'base64'));
    }

    if (cdp.errors.length > 0) {
      console.log('\nConsole errors:');
      cdp.errors.forEach((error) => console.log(' -', String(error).slice(0, 500)));
    } else {
      console.log('\nNo console errors captured.');
    }

    cdp.close();
  } finally {
    cleanup();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
