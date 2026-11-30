import { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, Linking, Platform, StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import type { DocumentPreferences } from '@/domain/models';
import { useAppData } from '@/features/app-data/app-data-provider';
import {
  getNotificationPermissionState,
  getScheduledDocumentNotificationCount,
  type NotificationPermissionState,
  scheduleDocumentNotifications,
} from '@/features/notifications/scheduler';
import { nativeWidgetsAvailable } from '@/features/widgets/native-widgets';
import { Button } from '@/ui/components/button';
import { Card } from '@/ui/components/card';
import { EmptyState } from '@/ui/components/empty-state';
import { MinIcon } from '@/ui/components/icon';
import { MinText } from '@/ui/components/min-text';
import { NavigationHeader } from '@/ui/components/navigation-header';
import { Screen } from '@/ui/components/screen';
import { SegmentedControl } from '@/ui/components/segmented-control';
import { spacing } from '@/ui/tokens';
import { useMinTheme } from '@/ui/use-min-theme';

const permissionLabels: Record<NotificationPermissionState, string> = {
  granted: 'Permesos pel sistema',
  provisional: 'Permesos discretament per iOS',
  undetermined: 'Encara no s’ha demanat permís',
  denied: 'Bloquejats als ajustos del sistema',
  unavailable: 'No disponibles en aquest entorn',
};

export default function NowPreferencesScreen() {
  const { selected, documentPreferences, updateDocumentPreferences } = useAppData();
  const { colors } = useMinTheme();
  const db = useSQLiteContext();
  const [working, setWorking] = useState(false);
  const [permission, setPermission] = useState<NotificationPermissionState | null>(null);
  const [scheduledCount, setScheduledCount] = useState(0);
  const document = selected?.document;
  const documentId = document?.documentId;

  const refreshNotificationState = useCallback(async () => {
    const [nextPermission, nextCount] = await Promise.all([
      getNotificationPermissionState(),
      documentId ? getScheduledDocumentNotificationCount(db, documentId) : Promise.resolve(0),
    ]);
    setPermission(nextPermission);
    setScheduledCount(nextCount);
  }, [db, documentId]);

  useEffect(() => {
    let active = true;
    void Promise.all([
      getNotificationPermissionState(),
      documentId ? getScheduledDocumentNotificationCount(db, documentId) : Promise.resolve(0),
    ]).then(([nextPermission, nextCount]) => {
      if (!active) return;
      setPermission(nextPermission);
      setScheduledCount(nextCount);
    });
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshNotificationState();
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, [db, documentId, refreshNotificationState]);
  const me = document?.people.find((person) => person.id === documentPreferences?.mePersonId);

  if (!document || !documentPreferences) {
    return <Screen><NavigationHeader title="La meva vista" mode="close" /><EmptyState title="Cap esdeveniment obert" body="Obre un esdeveniment abans de configurar la vista." /></Screen>;
  }

  const apply = async (patch: Partial<DocumentPreferences>) => {
    if (working) return;
    setWorking(true);
    try {
      await updateDocumentPreferences(patch);
      await refreshNotificationState();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Torna-ho a provar.';
      Alert.alert('No s’ha pogut actualitzar', message, [
        { text: 'D’acord', style: 'cancel' },
        ...(message.includes('sistema') ? [{ text: 'Obre els ajustos', onPress: () => void Linking.openSettings() }] : []),
      ]);
    } finally {
      setWorking(false);
    }
  };

  const togglePersonal = (enabled: boolean) => {
    if (enabled && !me) {
      router.push({ pathname: '/person-picker', params: { enable: 'personal' } });
      return;
    }
    void apply({ filter: enabled ? 'mine' : 'all' });
  };
  const reschedule = async () => {
    if (working) return;
    setWorking(true);
    try {
      const count = await scheduleDocumentNotifications(db, document, documentPreferences);
      await refreshNotificationState();
      Alert.alert('Avisos actualitzats', count ? `Hi ha ${count} ${count === 1 ? 'avís programat' : 'avisos programats'}.` : 'No hi ha tasques futures que compleixin el filtre.');
    } catch (error) {
      Alert.alert('No s’ha pogut actualitzar', error instanceof Error ? error.message : 'Torna-ho a provar.');
    } finally {
      setWorking(false);
    }
  };

  const remindersOn = documentPreferences.reminderMode !== 'off';
  const scope = me
    ? documentPreferences.includeCommon ? 'les teves tasques i les generals' : 'només les teves tasques'
    : 'totes les tasques';
  const permissionColor = permission === 'granted' || permission === 'provisional'
    ? colors.success
    : permission === 'denied' ? colors.error : colors.secondary;

  return (
    <Screen>
      <NavigationHeader title="La meva vista" mode="close" />
      <MinText style={[styles.lead, { color: colors.secondary }]}>Preferències de {document.event.title}. No afecten cap altre esdeveniment.</MinText>

      <View style={styles.section}>
        <MinText variant="label">Qui soc</MinText>
        <Card style={styles.identity}>
          <View style={styles.identityText}>
            <MinText style={styles.strong}>{me?.name ?? 'Encara no ho has indicat'}</MinText>
            <MinText variant="metadata" style={{ color: colors.secondary }}>{me ? 'Pots filtrar l’agenda per veure només el que et toca.' : 'Tria el teu nom per personalitzar Ara.'}</MinText>
          </View>
          <Button label={me ? 'Canvia' : 'Tria'} accessibilityLabel={me ? 'Canvia qui soc' : 'Tria qui soc'} icon="person" variant="secondary" onPress={() => router.push('/person-picker')} style={styles.compactButton} />
        </Card>
      </View>

      <View style={styles.section}>
        <MinText variant="label">Quines tasques</MinText>
        <QuickSwitch
          label="Només les meves tasques"
          description="Filtra l’agenda d’Ara. El que passa ara mateix sempre es mostra."
          value={documentPreferences.filter === 'mine'}
          disabled={working}
          onValueChange={togglePersonal}
        />
        <QuickSwitch
          label="Inclou tasques generals"
          description="Compta les tasques per a tothom com si fossin teves."
          value={documentPreferences.includeCommon}
          disabled={working}
          onValueChange={(includeCommon) => void apply({ includeCommon })}
        />
        <MinText variant="caption" style={{ color: colors.secondary }}>
          {me ? `Els avisos i l’Activitat en directe segueixen ${scope}.` : 'Fins que no indiquis qui ets, els avisos i l’Activitat en directe segueixen totes les tasques.'}
        </MinText>
      </View>

      <View style={styles.section}>
        <MinText variant="label">Avisos</MinText>
        <QuickSwitch
          label="Avisa’m abans de cada tasca"
          description={`Avisos locals per a ${scope}.`}
          value={remindersOn}
          disabled={working}
          onValueChange={(enabled) => void apply({ reminderMode: enabled ? 'all' : 'off' })}
        />
        {remindersOn ? (
          <>
            <SegmentedControl
              label="Antelació"
              value={`${documentPreferences.reminderMinutes ?? 10}`}
              options={[{ value: '5', label: '5 min' }, { value: '10', label: '10 min' }, { value: '15', label: '15 min' }]}
              onChange={(value) => void apply({ reminderMinutes: Number(value) as 5 | 10 | 15 })}
            />
            <Card style={styles.statusCard}>
              <View style={styles.statusRow}>
                <MinIcon name="notifications" size={22} color={permissionColor} />
                <View style={styles.identityText}>
                  <MinText style={styles.strong}>{permission ? permissionLabels[permission] : 'Comprovant els permisos…'}</MinText>
                  <MinText variant="metadata" style={{ color: colors.secondary }}>{`${scheduledCount} ${scheduledCount === 1 ? 'avís programat' : 'avisos programats'} ara mateix.`}</MinText>
                </View>
              </View>
              {permission === 'denied' ? <Button label="Obre els ajustos del sistema" variant="quiet" onPress={() => void Linking.openSettings()} /> : null}
            </Card>
            <Button label="Reprograma els avisos" icon="notifications" variant="quiet" loading={working} onPress={reschedule} />
          </>
        ) : null}
      </View>

      {Platform.OS === 'ios' && nativeWidgetsAvailable() ? (
        <View style={styles.section}>
          <MinText variant="label">Pantalla bloquejada</MinText>
          <QuickSwitch
            label="Activitat en directe"
            description={`Mostra la tasca actual i la següent (${scope}) a la pantalla bloquejada i a la Dynamic Island.`}
            value={documentPreferences.liveMode !== 'off'}
            disabled={working}
            onValueChange={(enabled) => void apply({ liveMode: enabled ? 'all' : 'off' })}
          />
        </View>
      ) : null}
    </Screen>
  );
}

function QuickSwitch({ label, description, value, disabled, onValueChange }: { label: string; description: string; value: boolean; disabled: boolean; onValueChange: (value: boolean) => void }) {
  const { colors } = useMinTheme();
  return (
    <Card style={styles.switchCard}>
      <View style={styles.switchText}>
        <MinText style={styles.strong}>{label}</MinText>
        <MinText variant="metadata" style={{ color: colors.secondary }}>{description}</MinText>
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
        trackColor={{ false: colors.line, true: colors.brand }}
        thumbColor={colors.raised}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  lead: { marginBottom: spacing.x6 },
  section: { gap: spacing.x3, marginBottom: spacing.x6 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.x3 },
  identityText: { flex: 1, minWidth: 0, gap: spacing.x1 },
  compactButton: { paddingHorizontal: spacing.x3 },
  switchCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.x4 },
  switchText: { flex: 1, minWidth: 0, gap: spacing.x1 },
  strong: { fontWeight: '600' },
  statusCard: { gap: spacing.x3 },
  statusRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.x3 },
});
