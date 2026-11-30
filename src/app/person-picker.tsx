import { useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { useAppData } from '@/features/app-data/app-data-provider';
import { PressableCard } from '@/ui/components/card';
import { EmptyState } from '@/ui/components/empty-state';
import { FormField } from '@/ui/components/form-field';
import { MinIcon } from '@/ui/components/icon';
import { MinText } from '@/ui/components/min-text';
import { NavigationHeader } from '@/ui/components/navigation-header';
import { Screen } from '@/ui/components/screen';
import { spacing } from '@/ui/tokens';
import { useMinTheme } from '@/ui/use-min-theme';
import { goBack } from '@/ui/go-back';

export default function PersonPickerScreen() {
  const { after, enable } = useLocalSearchParams<{ after?: string; enable?: string }>();
  const { selected, documentPreferences, updateDocumentPreferences } = useAppData();
  const { colors } = useMinTheme();
  const repeatedPersonNames = useMemo(() => {
    const counts = new Map<string, number>();
    selected?.document.people.forEach((person) => {
      const name = person.name.trim().toLocaleLowerCase('ca');
      counts.set(name, (counts.get(name) ?? 0) + 1);
    });
    return new Set([...counts.entries()].filter(([, count]) => count > 1).map(([name]) => name));
  }, [selected]);
  const [personQuery, setPersonQuery] = useState('');
  const visiblePeople = useMemo(() => {
    const normalized = personQuery.trim().toLocaleLowerCase('ca').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (!normalized) return selected?.document.people ?? [];
    return selected?.document.people.filter((person) => {
      const searchable = `${person.name} ${person.disambiguation ?? ''}`.toLocaleLowerCase('ca').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      return searchable.includes(normalized);
    }) ?? [];
  }, [personQuery, selected]);

  const savePerson = async (mePersonId: string | null) => {
    try {
      await updateDocumentPreferences({
        mePersonId,
        filter: mePersonId ? (enable === 'personal' ? 'mine' : documentPreferences?.filter ?? 'all') : 'all',
        ...(mePersonId && enable === 'reminders'
          ? { reminderMode: 'mine' as const, reminderMinutes: documentPreferences?.reminderMinutes ?? 10 }
          : {}),
        ...(mePersonId && enable === 'live' ? { liveMode: 'mine' as const } : {}),
      });
      if (after === 'now') router.replace('/(tabs)');
      else goBack();
    } catch (error) {
      Alert.alert('No s’ha pogut canviar la identitat', error instanceof Error ? error.message : 'Revisa la configuració dels avisos i torna-ho a provar.');
    }
  };

  if (!selected || !documentPreferences) return <Screen><NavigationHeader title="Qui ets?" mode="close" /><EmptyState title="Cap esdeveniment obert" body="Obre un esdeveniment abans de triar qui ets." /></Screen>;
  return (
    <Screen>
      <NavigationHeader title="Qui ets?" mode="close" />
      <MinText style={[styles.lead, { color: colors.secondary }]}>Tria el teu nom. No cal indicar cap càrrec. La selecció només es desa en aquest dispositiu.</MinText>
      <View style={styles.search}>
        <FormField
          label="Cerca el teu nom"
          value={personQuery}
          onChangeText={setPersonQuery}
          placeholder="Nom o cognoms"
          returnKeyType="search"
          autoCorrect={false}
          clearButtonMode="while-editing"
          reserveErrorSpace={false}
        />
      </View>
      {!visiblePeople.length ? (
        <EmptyState
          title="Cap coincidència"
          body={personQuery.trim() ? 'Prova amb una altra part del nom.' : 'Aquest esdeveniment no té cap persona.'}
        />
      ) : null}
      <View style={styles.list} accessibilityRole="radiogroup" accessibilityLabel="Tria qui ets">
        {visiblePeople.map((person) => {
          const isMe = person.id === documentPreferences.mePersonId;
          const showDisambiguation = repeatedPersonNames.has(person.name.trim().toLocaleLowerCase('ca')) && person.disambiguation;
          return (
            <PressableCard
              key={person.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: isMe }}
              accessibilityLabel={`Aquesta persona soc jo: ${person.name}${showDisambiguation ? `, ${person.disambiguation}` : ''}`}
              onPress={() => void savePerson(person.id)}>
              <View style={styles.row}>
                <View style={styles.text}>
                  <MinText variant="label">{person.name}</MinText>
                  {showDisambiguation ? <MinText variant="metadata" style={{ color: colors.secondary }}>{person.disambiguation}</MinText> : null}
                </View>
                <MinIcon name={isMe ? 'radioOn' : 'radioOff'} size={24} color={isMe ? colors.brand : colors.secondary} />
              </View>
            </PressableCard>
          );
        })}
        <PressableCard
          accessibilityRole="radio"
          accessibilityState={{ checked: documentPreferences.mePersonId === null }}
          onPress={() => void savePerson(null)}>
          <View style={styles.row}><MinText style={styles.text}>Encara no ho sé</MinText><MinIcon name={documentPreferences.mePersonId === null ? 'radioOn' : 'radioOff'} size={24} color={documentPreferences.mePersonId === null ? colors.brand : colors.secondary} /></View>
        </PressableCard>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  lead: { marginTop: spacing.x2, marginBottom: spacing.x5 },
  search: { marginBottom: spacing.x4 },
  list: { gap: spacing.x3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.x4 },
  text: { flex: 1, minWidth: 0, gap: spacing.x1 },
});
