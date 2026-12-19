import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { useAppData } from '@/features/app-data/app-data-provider';
import { PressableCard } from '@/ui/components/card';
import { MinIcon } from '@/ui/components/icon';
import { MinText } from '@/ui/components/min-text';
import { Screen } from '@/ui/components/screen';
import { SegmentedControl } from '@/ui/components/segmented-control';
import { radius, spacing } from '@/ui/tokens';
import { useMinTheme } from '@/ui/use-min-theme';

export default function SettingsScreen() {
  const { selected, appPreferences, updateAppPreferences } = useAppData();
  const { colors } = useMinTheme();

  return (
    <Screen>
      <View style={styles.header}>
        <MinText variant="hero" accessibilityRole="header">Configuració</MinText>
        <MinText variant="metadata" style={{ color: colors.secondary }}>Ajustos generals de min, iguals per a tots els esdeveniments.</MinText>
      </View>

      <View style={styles.section}>
        <MinText variant="label">Aparença</MinText>
        <SegmentedControl
          label="Aparença"
          value={appPreferences.theme}
          options={[{ value: 'system', label: 'Sistema' }, { value: 'light', label: 'Clar' }, { value: 'dark', label: 'Fosc' }]}
          onChange={(theme) => void updateAppPreferences({ theme })}
        />
      </View>

      <View style={styles.section}>
        <MinText variant="label">Dades locals</MinText>
        <PressableCard accessibilityLabel="Gestiona les dades locals" onPress={() => router.push('/data-management')}>
          <View style={styles.aboutRow}>
            <View style={[styles.iconBox, { backgroundColor: colors.peach }]}><MinIcon name="download" size={24} color={colors.text} /></View>
            <View style={styles.aboutText}>
              <MinText style={styles.strong}>Còpia de seguretat i restauració</MinText>
              <MinText variant="metadata" style={{ color: colors.secondary }}>Exporta documents, revisions, preferències i marques personals</MinText>
            </View>
            <MinIcon name="chevronRight" size={20} color={colors.secondary} />
          </View>
        </PressableCard>
      </View>

      <View style={styles.section}>
        <MinText variant="label">min</MinText>
        <PressableCard accessibilityLabel="Sobre min" onPress={() => router.push('/about')}>
          <View style={styles.aboutRow}>
            <View style={[styles.iconBox, { backgroundColor: colors.lilac }]}><MinIcon name="info" size={24} color={colors.brand} /></View>
            <View style={styles.aboutText}>
              <MinText style={styles.strong}>Sobre min</MinText>
              <MinText variant="metadata" style={{ color: colors.secondary }}>Versió, desenvolupador i més projectes</MinText>
            </View>
            <MinIcon name="chevronRight" size={20} color={colors.secondary} />
          </View>
        </PressableCard>
      </View>
      {selected ? (
        <View style={styles.section}>
          <MinText variant="label">Esdeveniment obert</MinText>
          <PressableCard accessibilityLabel="Obre la meva vista" onPress={() => router.push('/now-preferences')}>
            <View style={styles.aboutRow}>
              <View style={[styles.iconBox, { backgroundColor: colors.lilac }]}><MinIcon name="person" size={24} color={colors.brand} /></View>
              <View style={styles.aboutText}>
                <MinText style={styles.strong}>La meva vista</MinText>
                <MinText variant="metadata" style={{ color: colors.secondary }}>Qui soc, filtre, avisos i Activitat en directe de {selected.document.event.title}</MinText>
              </View>
              <MinIcon name="chevronRight" size={20} color={colors.secondary} />
            </View>
          </PressableCard>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.x1, marginBottom: spacing.x6 },
  section: { gap: spacing.x3, marginBottom: spacing.x8 },
  strong: { fontWeight: '600' },
  aboutRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.x3 },
  aboutText: { flex: 1, minWidth: 0, gap: spacing.x1 },
  iconBox: { width: 46, height: 46, borderRadius: radius.input, alignItems: 'center', justifyContent: 'center' },
});
