// Local test server: the real API with a stand-in model (no Anthropic key needed).
import { serve } from '@hono/node-server';
import { readFileSync } from 'node:fs';
import { createApp } from './src/app';
import { Store } from './src/store';
import { TranslationStore } from './src/translations';
const catalog = JSON.parse(readFileSync('../../packages/core/src/ui-catalog.json', 'utf8'));
const llm = { messages: { create: async (a: { system: string; messages: { content: unknown }[] }) => {
  const prompt = String(a.messages[a.messages.length - 1].content);
  if (prompt.includes('Strings:\n')) {
    const code = /into ([^(]+)\(/.exec(prompt)?.[1].trim() ?? '?';
    const texts: string[] = JSON.parse(prompt.slice(prompt.lastIndexOf('Strings:\n') + 9));
    return { content: [{ type: 'text', text: JSON.stringify(texts.map((t) => `〔${code.slice(0, 3)}〕${t}`)) }] };
  }
  const lang = /Reply in ([^,]+),/.exec(a.system)?.[1] ?? 'English';
  return { content: [{ type: 'text', text: `(${lang}) Let us look at this calmly. **What lies ahead**\n- Jupiter supports you.\n**How to proceed**\n1. Take one step.` }] };
} } };
const app = createApp({ store: new Store(null), llm: llm as never, devOtp: true, translations: new TranslationStore(null), catalog });
serve({ fetch: app.fetch, port: 8790 }, () => console.log('fake api on 8790'));
