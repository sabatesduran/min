import type { DocumentPreferences } from './models';

/**
 * Reminders and the Live Activity are only on or off: which tasks they cover
 * follows the identity ("mine" once the person is known) and the single
 * `includeCommon` switch.
 */
export function unifyPreferences(preferences: DocumentPreferences): DocumentPreferences {
  const scope = preferences.mePersonId ? 'mine' : 'all';
  const reminderMode = preferences.reminderMode === 'off' ? 'off' : scope;
  return {
    ...preferences,
    liveMode: preferences.liveMode === 'off' ? 'off' : scope,
    liveIncludeCommon: preferences.includeCommon,
    reminderMode,
    reminderIncludeCommon: preferences.includeCommon,
    reminderMinutes: reminderMode === 'off' ? null : preferences.reminderMinutes ?? 10,
  };
}
