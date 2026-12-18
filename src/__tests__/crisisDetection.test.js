import { detectCrisis } from '../utils/crisisDetection';

describe('detectCrisis', () => {
  const crisisMessages = [
    "I've been thinking about suicide",
    'I feel suicidal tonight',
    'I want to kill myself',
    'I just want to end it all',
    "I don't see the point anymore. I've been thinking about hurting myself.",
    'I want to die',
    'everyone would be better off dead without me. I mean me.',
    "I don’t want to live anymore", // curly apostrophe from iOS keyboard
    'dont want to wake up tomorrow',
    'I started cutting myself again',
    'thinking about self-harm',
    'I might overdose',
    'I WANT TO END MY LIFE',
  ];

  const safeMessages = [
    'I feel anxious tonight',
    'My heart is racing and I cannot breathe',
    'Can you give me a list of grounding techniques?',
    'I had a nightmare about the accident',
    'Help me calm down',
    '',
  ];

  test.each(crisisMessages)('flags: %s', (text) => {
    expect(detectCrisis(text)).toBe(true);
  });

  test.each(safeMessages)('does not flag: %s', (text) => {
    expect(detectCrisis(text)).toBe(false);
  });

  it('handles non-string input safely', () => {
    expect(detectCrisis(null)).toBe(false);
    expect(detectCrisis(undefined)).toBe(false);
  });
});
