import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RecentCard } from '@/components/home/RecentCard';
import { ScreenScroll, SectionTitle } from '@/components/ui';
import { HealthTip } from '@/components/wellness/HealthTip';
import { HOME_SECTIONS } from '@/data/homeContent';
import { mixedTips } from '@/data/principles';
import { useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { useProfile } from '@/services/profile';
import { useRecents, type RecentItem, type RecentKind } from '@/services/recents';
import { Colors } from '@/theme';
import { Type } from '@/typography';

const palette = {
  ink: '#252516',
  muted: '#5C6B82',
  white: '#FFFFFF',
};

const ALL_PRINCIPLE_TIPS = mixedTips();

const HINTS: StringKey[] = [
  'hint_nutr_7',
  'hint_water_6',
  'workout_hint_7',
  'hint_sun_6',
  'hint_rest_6',
  'hint_trust_7',
  'hint_air_7',
  'hint_temp_6','hint_nutr_1', 'hint_air_1', 'hint_nutr_2', 'workout_hint_1', 'hint_nutr_3', 'workout_hint_2'];

const MAX_CONTENT_WIDTH = 1100;
const PAGE_PADDING = 16;
const GAP = 16;

/** Phones scroll each list sideways; wider containers show a wrapping grid of 2–3 columns. */
function layoutFor(containerWidth: number) {
  const wide = containerWidth >= 560;
  const columns = containerWidth >= 900 ? 3 : 2;
  const cardWidth = wide
    ? Math.floor((containerWidth - GAP * (columns - 1)) / columns)
    : Math.min(containerWidth * 0.78, 320);
  return { wide, cardWidth };
}

export default function HomeScreen() {
  const { t, language } = useI18n();
  const { profile } = useProfile();
  const [notifications, setNotifications] = useState(false);
  const { width: windowWidth } = useWindowDimensions();
  const [measured, setMeasured] = useState(0);
  const { wide, cardWidth } = layoutFor(measured || windowWidth - PAGE_PADDING * 2);
  const recents: Record<RecentKind, RecentItem[]> = {
    talk: useRecents('talk'),
    nutrition: useRecents('nutrition'),
    workout: useRecents('workout'),
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.page}>
      <ScreenScroll background={Colors.home}>
        <View
          style={styles.content}
          onLayout={(event) => setMeasured(Math.floor(event.nativeEvent.layout.width))}>
          <View style={styles.header}>
            <View style={styles.brandBlock}>
              <Text style={styles.brand}>PANORAMA LIFESTYLE</Text>
              <Text style={[styles.greeting, wide && styles.greetingWide]}>
                {t('home_greeting', profile.name || t('user_default'))}
              </Text>
            </View>
            <Pressable
              role="button"
              aria-label={t('home_notifications')}
              onPress={() => setNotifications(true)}
              style={styles.bell}>
              <MaterialCommunityIcons name="bell-outline" size={22} color={Colors.home} />
            </Pressable>
          </View>

          <HealthTip hintKeys={HINTS} extraTips={ALL_PRINCIPLE_TIPS} variant="light" color={Colors.home} />

          {HOME_SECTIONS.map((section) => {
            const items = recents[section.kind];
            return (
              <View key={section.titleKey} style={styles.section}>
                <View style={styles.sectionHeader}>
                  <SectionTitle color={palette.ink}>{t(section.titleKey)}</SectionTitle>
                  <Pressable
                    role="link"
                    onPress={() => router.navigate(section.href as Href)}
                    hitSlop={10}
                    style={styles.allLink}>
                    <Text style={styles.all}>{t(section.seeAllKey)}</Text>
                  </Pressable>
                </View>

                {items.length === 0 ? (
                  <Pressable
                    role="link"
                    onPress={() => router.navigate(section.href as Href)}
                    style={({ pressed }) => [styles.empty, pressed && styles.pressed]}>
                    <MaterialCommunityIcons name={section.icon} size={28} color={palette.ink} />
                    <View style={styles.emptyText}>
                      <Text style={styles.emptyMessage}>{t(section.emptyKey)}</Text>
                      <Text style={styles.emptyAction}>{t('home_explore')}</Text>
                    </View>
                  </Pressable>
                ) : wide ? (
                  <View style={styles.grid}>
                    {items.slice(0, 6).map((item) => (
                      <RecentCard
                        key={item.id}
                        item={item}
                        color={section.color}
                        icon={section.icon}
                        dateLabel={new Date(item.viewedAt).toLocaleDateString(language)}
                        width={cardWidth}
                      />
                    ))}
                  </View>
                ) : (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    snapToInterval={cardWidth + GAP}
                    decelerationRate="fast"
                    contentContainerStyle={styles.cards}
                    style={styles.carousel}>
                    {items.map((item) => (
                      <RecentCard
                        key={item.id}
                        item={item}
                        color={section.color}
                        icon={section.icon}
                        dateLabel={new Date(item.viewedAt).toLocaleDateString(language)}
                        width={cardWidth}
                      />
                    ))}
                  </ScrollView>
                )}
              </View>
            );
          })}
        </View>

        <Modal
          visible={notifications}
          transparent
          animationType="fade"
          accessibilityViewIsModal
          onRequestClose={() => setNotifications(false)}>
          <View style={styles.scrim}>
            <View style={styles.modal}>
              <SectionTitle color={palette.ink}>{t('home_notifications')}</SectionTitle>
              <Text style={styles.body}>{t('home_empty_notifications')}</Text>
              <Pressable role="button" onPress={() => setNotifications(false)} style={styles.close}>
                <Text style={styles.closeText}>{t('home_close')}</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      </ScreenScroll>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.home },
  content: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  brandBlock: { gap: 6, flex: 1 },
  brand: { ...Type.eyebrow, color: 'rgba(37, 37, 22, 0.72)' },
  greeting: { ...Type.title, color: palette.ink },
  greetingWide: { ...Type.heading },
  bell: {
    width: 48,
    height: 48,
    backgroundColor: palette.white,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.08)',
  },
  section: { marginBottom: 12 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  allLink: { minHeight: 44, justifyContent: 'center', marginBottom: 12 },
  all: { ...Type.label, color: palette.ink },
  carousel: { marginHorizontal: -PAGE_PADDING },
  cards: { paddingHorizontal: PAGE_PADDING, gap: GAP, paddingBottom: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  pressed: { opacity: 0.8 },
  empty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 20,
    borderRadius: 24,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(37, 37, 22, 0.45)',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  emptyText: { flex: 1, gap: 4 },
  emptyMessage: { ...Type.body, color: palette.ink },
  emptyAction: { ...Type.label, color: palette.ink, textDecorationLine: 'underline' },
  body: { ...Type.body, color: palette.muted },
  scrim: { flex: 1, backgroundColor: '#25251655', alignItems: 'center', justifyContent: 'center', padding: 24 },
  modal: { width: '100%', maxWidth: 380, padding: 24, borderRadius: 24, backgroundColor: palette.white, gap: 12 },
  close: { backgroundColor: Colors.home, borderRadius: 12, padding: 15, minHeight: 48, alignItems: 'center' },
  closeText: { color: palette.white },
});
