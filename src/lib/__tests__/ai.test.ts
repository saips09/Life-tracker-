import { estimate, toItems } from '../ai';

const item = { name: 'Chicken nuggets', qty: 8, unit: 'piece', kcal: 340, protein_g: 18, carbs_g: 20, fat_g: 20, confidence: 0.9 };

const reply = (body: unknown, status = 200) =>
  jest.fn(async () => ({ ok: status < 300, status, json: async () => body }) as unknown as Response) as unknown as typeof fetch;

describe('Lift Log AI online tier', () => {
  it('uses the offline parser when no key is saved', async () => {
    const r = await estimate('8 nuggets');
    expect(r.source).toBe('offline');
    expect(r.items[0].name).toBe('Chicken nuggets');
  });

  it('parses an OpenAI strict-schema answer and sends the key only to OpenAI', async () => {
    const f = reply({ choices: [{ message: { content: JSON.stringify({ items: [item] }) } }] });
    const r = await estimate('8 nuggets', { ai: { provider: 'openai', key: 'sk-test' }, fetchImpl: f });
    expect(r.source).toBe('openai');
    expect(r.items[0]).toMatchObject({ name: 'Chicken nuggets', kcal: 340, protein: 18 });
    const [url, init] = (f as jest.Mock).mock.calls[0];
    expect(url).toBe('https://api.openai.com/v1/chat/completions');
    expect(init.headers.Authorization).toBe('Bearer sk-test');
    expect(JSON.parse(init.body).response_format.json_schema.strict).toBe(true);
  });

  it('parses a Gemini JSON answer', async () => {
    const f = reply({ candidates: [{ content: { parts: [{ text: JSON.stringify({ items: [item] }) }] } }] });
    const r = await estimate('8 nuggets', { ai: { provider: 'gemini', key: 'g-test' }, fetchImpl: f });
    expect(r.source).toBe('gemini');
    const [url, init] = (f as jest.Mock).mock.calls[0];
    expect(url).toContain('generativelanguage.googleapis.com');
    expect(init.headers['x-goog-api-key']).toBe('g-test');
  });

  it('falls back offline on an HTTP error or a malformed answer', async () => {
    const bad = await estimate('2 eggs', { ai: { provider: 'openai', key: 'sk' }, fetchImpl: reply({}, 401) });
    expect(bad.source).toBe('offline');
    expect(bad.note).toMatch(/rejected the key/);
    expect(bad.items[0].name).toBe('Egg');
    const junk = await estimate('2 eggs', { ai: { provider: 'gemini', key: 'g' }, fetchImpl: reply({ candidates: [{ content: { parts: [{ text: '{"items":[{"name":"x"}]}' }] } }] }) });
    expect(junk.source).toBe('offline');
  });

  it('rejects out-of-range numbers', () => {
    expect(() => toItems({ items: [{ ...item, kcal: -5 }] })).toThrow();
    expect(() => toItems({ items: [] })).toThrow();
  });
});
