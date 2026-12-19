import { describe, expect, it } from 'vitest';

import { makePreferences } from '@/test/fixtures';

import { unifyPreferences } from './preferences';

describe('unifyPreferences', () => {
  it('keeps reminders and the Live Activity off when they were off', () => {
    const result = unifyPreferences({ ...makePreferences(), mePersonId: 'p1' });
    expect(result.reminderMode).toBe('off');
    expect(result.liveMode).toBe('off');
    expect(result.reminderMinutes).toBeNull();
  });

  it('follows the identity and the single general-tasks switch', () => {
    const result = unifyPreferences({
      ...makePreferences(),
      mePersonId: 'p1',
      includeCommon: false,
      reminderMode: 'all',
      reminderIncludeCommon: true,
      reminderMinutes: 15,
      liveMode: 'all',
      liveIncludeCommon: true,
    });
    expect(result).toMatchObject({
      reminderMode: 'mine', reminderIncludeCommon: false, reminderMinutes: 15, liveMode: 'mine', liveIncludeCommon: false,
    });
  });

  it('covers every task while the person is unknown', () => {
    const result = unifyPreferences({ ...makePreferences(), mePersonId: null, reminderMode: 'mine', liveMode: 'mine' });
    expect(result).toMatchObject({ reminderMode: 'all', liveMode: 'all', reminderMinutes: 10 });
  });
});
