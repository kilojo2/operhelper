/**
 * Shared AI contract for the goal generator.
 * Used by the website, Electron application and browser extension.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.GoalGenerator = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const TAGS = Object.freeze([
    { tag: 'feet', label: '#feet' },
    { tag: 'ass', label: '#ass' },
    { tag: 'tits', label: '#tits' },
    { tag: 'face', label: '#face' },
    { tag: 'lips', label: '#lips' },
    { tag: 'finger', label: '#finger' },
    { tag: 'pussy', label: '#pussy' }
  ]);

  const SYSTEM_PROMPT = [
    'You are a tip-menu goals generator for an adult webcam model.',
    'Return only a valid JSON object without markdown or explanations.',
    'Exact schema: {"goals":[{"en":"English goal with 1-2 emoji","ru":"the same English goal repeated exactly"}]}.',
    'Each goal is a short action phrase from the model’s point of view and strictly matches the requested category.',
    'The JSON must contain exactly 10 different items; both fields are required in each item.'
  ].join('\n');

  function normalizeTag(value) {
    const tag = String(value || '').trim().toLocaleLowerCase('en-US');
    return TAGS.some((item) => item.tag === tag) ? tag : '';
  }

  function buildMessages(tag, avoid, retry) {
    const normalizedTag = normalizeTag(tag);
    if (!normalizedTag) throw new Error('Choose a valid goal category.');
    const exclusions = Array.isArray(avoid)
      ? avoid.map((item) => String(item || '').trim()).filter(Boolean).slice(-30)
      : [];
    const instruction = [
      `Category: #${normalizedTag}. Generate 10 new goals.`,
      exclusions.length ? `Do not repeat these goals: ${JSON.stringify(exclusions)}.` : '',
      retry ? 'The previous response failed the check. Return the JSON again, exactly according to the schema.' : ''
    ].filter(Boolean).join('\n');
    return [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: instruction }
    ];
  }

  function parseResponse(content, aiJson, limit) {
    const parser = aiJson && typeof aiJson.parseGoalItems === 'function'
      ? aiJson : (typeof globalThis !== 'undefined' ? globalThis.AiJson : null);
    if (!parser || typeof parser.parseGoalItems !== 'function') {
      throw new Error('The JSON check module did not load.');
    }
    const items = parser.parseGoalItems(content, limit || 10);
    if (!items.length) throw new Error('The AI did not return goals in the right format.');
    return items;
  }

  return { TAGS, SYSTEM_PROMPT, normalizeTag, buildMessages, parseResponse };
});
