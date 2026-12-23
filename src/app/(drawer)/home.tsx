import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Fragment, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Image } from 'expo-image';
import { WeekSummary } from '@/components/home/WeekSummary';
import { Card, ScreenScroll, SectionTitle } from '@/components/ui';
import { HealthTip } from '@/components/wellness/HealthTip';
import { HOME_SECTIONS } from '@/data/homeContent';
import { mealImageFor } from '@/features/nutrition/data/mealMedia';
import { mixedTips } from '@/data/principles';
import { useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { cleanVideoTitle, relativeDay } from '@/utils/titles';
import { useProfile } from '@/services/profile';
import { clearRecents, useRecents, type RecentItem, type RecentKind } from '@/services/recents';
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

const MAX_CONTENT_WIDTH = 760;
const MAX_RECENT = 6;

type Filter = 'all' | RecentKind;
const FILTERS: { id: Filter; labelKey: StringKey }[] = [
  { id: 'all', labelKey: 'home_all' },
  { id: 'talk', labelKey: 'home_conversations' },
  { id: 'nutrition', labelKey: 'home_nutrition' },
  { id: 'workout', labelKey: 'home_exercises' },
];

export default function HomeScreen() {
  const { t, language } = useI18n();
  const { profile } = useProfile();
  const [notifications, setNotifications] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [width, setWidth] = useState(0);
  // Clearing can't be undone, so the first press only asks for confirmation.
  const [confirmingClear, setConfirmingClear] = useState(false);
  const twoColumns = width >= 560;
  // On narrow phones the four filters share one row instead of wrapping.
  const tight = width > 0 && width < 330;
  const dateLabel = (item: RecentItem) =>
    relativeDay(item.viewedAt, language, { today: t('nutrition_today'), yesterday: t('date_yesterday') });
  const recents: Record<RecentKind, RecentItem[]> = {
    talk: useRecents('talk'),
    nutrition: useRecents('nutrition'),
    workout: useRecents('workout'),
  };
  // "All" mixes the three kinds by recency; each other filter lists only its own kind.
  const pool = filter === 'all' ? Object.values(recents).flat() : recents[filter];
  const shown = [...pool].sort((a, b) => b.viewedAt - a.viewedAt).slice(0, MAX_RECENT);
  const hasHistory = Object.values(recents).some((items) => items.length > 0);
  const pressClear = () => {
    if (confirmingClear) clearRecents();
    setConfirmingClear(!confirmingClear);
  };
  const emptySection = filter === 'all' ? HOME_SECTIONS[0] : sectionOf(filter);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.page}>
      <ScreenScroll background={Colors.home}>
        <View style={styles.content} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          <View style={styles.header}>
            <View style={styles.brandBlock}>
              <Text style={styles.brand}>PANORAMA LIFESTYLE</Text>
              <Text style={styles.greeting}>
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

          <View style={styles.resumeHead}>
            <SectionTitle color={palette.ink}>{t('home_resume')}</SectionTitle>
            {hasHistory && (
              <Pressable role="button" onPress={pressClear} style={styles.clear}>
                <Text style={styles.clearText}>{t(confirmingClear ? 'home_clear_confirm' : 'home_clear')}</Text>
              </Pressable>
            )}
          </View>
          <View role="tablist" style={[styles.filters, tight && styles.filtersTight]}>
            {FILTERS.map((option) => {
              const selected = filter === option.id;
              return (
                <Pressable
                  key={option.id}
                  role="tab"
                  aria-selected={selected}
                  onPress={() => {
                    setFilter(option.id);
                    setConfirmingClear(false);
                  }}
                  style={[styles.filter, tight && styles.filterTight, selected && styles.filterSelected]}>
                  <Text style={[styles.filterText, selected && styles.filterTextSelected]}>{t(option.labelKey)}</Text>
                </Pressable>
              );
            })}
          </View>
          {shown.length === 0 ? (
            <Card padding={0} style={styles.resume}>
              <ResumeRow section={emptySection} item={undefined} dateLabel={dateLabel} />
            </Card>
          ) : (
            <View style={styles.columns}>
              {(twoColumns ? [shown.filter((_, i) => i % 2 === 0), shown.filter((_, i) => i % 2 === 1)] : [shown]).map(
                (column, columnIndex) =>
                  column.length > 0 && (
                    <Card key={columnIndex} padding={0} style={[styles.resume, styles.column]}>
                      {column.map((item, index) => (
                        <Fragment key={`${item.kind}:${item.id}`}>
                          {index > 0 && <View style={styles.divider} />}
                          <ResumeRow section={sectionOf(item.kind)} item={item} dateLabel={dateLabel} />
                        </Fragment>
                      ))}
                    </Card>
                  ),
              )}
            </View>
          )}

          <WeekSummary titleColor={palette.ink} />

          <HealthTip hintKeys={HINTS} extraTips={ALL_PRINCIPLE_TIPS} variant="light" color={Colors.home} compact />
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

type HomeSection = (typeof HOME_SECTIONS)[number];

const sectionOf = (kind: RecentKind): HomeSection =>
  HOME_SECTIONS.find((section) => section.kind === kind) ?? HOME_SECTIONS[0];

/** One line per kind: the last item opened, or an invitation to explore when there is none. */
function ResumeRow({
  section,
  item,
  dateLabel,
}: {
  section: HomeSection;
  item: RecentItem | undefined;
  dateLabel: (item: RecentItem) => string;
}) {
  const { t } = useI18n();
  const image = item
    ? item.kind === 'nutrition'
      ? mealImageFor(item.id)
      : { uri: `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg` }
    : undefined;

  return (
    <Pressable
      role="link"
      aria-label={item ? `${t(section.titleKey)}: ${item.title}` : `${t(section.titleKey)}: ${t(section.emptyKey)}`}
      onPress={() => router.navigate((item?.href ?? section.href) as Href)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={[styles.thumb, { backgroundColor: `${section.color}33` }]}>
        {image !== undefined ? (
          <Image source={image} alt="" style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        ) : (
          <MaterialCommunityIcons name={section.icon} size={22} color={section.color} />
        )}
      </View>
      <View style={styles.rowText}>
        <Text style={styles.eyebrow} numberOfLines={1}>
          {t(section.titleKey)}
          {item ? `${item.kind === 'talk' ? ` · ${item.category}` : ''} · ${dateLabel(item)}` : ''}
        </Text>
        <Text style={styles.rowTitle} numberOfLines={2}>
          {item ? cleanVideoTitle(item.title, true) : `${t(section.emptyKey)} ${t('home_explore')}`}
        </Text>
      </View>
      <MaterialIcons name="chevron-right" size={20} color="#79747E" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.home },
  content: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  brandBlock: { gap: 6, flex: 1 },
  brand: { ...Type.eyebrow, color: 'rgba(37, 37, 22, 0.72)' },
  greeting: { ...Type.title, color: palette.ink },
  bell: {
    width: 48,
    height: 48,
    backgroundColor: palette.white,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.08)',
  },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  filter: { minHeight: 44, paddingHorizontal: 10, borderRadius: 20, borderWidth: 1.5, borderColor: 'rgba(37, 37, 22, 0.45)', justifyContent: 'center' },
  filtersTight: { flexWrap: 'nowrap', gap: 4 },
  filterTight: { flexGrow: 1, paddingHorizontal: 4, alignItems: 'center' },
  filterSelected: { backgroundColor: palette.ink, borderColor: palette.ink },
  filterText: { ...Type.label, color: palette.ink },
  filterTextSelected: { color: palette.white },
  resumeHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  // A 44px touch target that takes no more height than the title beside it.
  clear: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8, marginTop: -14, marginBottom: -2 },
  clearText: { ...Type.label, color: palette.ink, textDecorationLine: 'underline' },
  resume: { marginBottom: 16 },
  columns: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  column: { flex: 1 },
  divider: { height: 1, backgroundColor: 'rgba(0, 0, 0, 0.06)' },
  pressed: { opacity: 0.8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 10, minHeight: 60 },
  thumb: { width: 44, height: 44, borderRadius: 10, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1 },
  eyebrow: { ...Type.eyebrow, color: '#49454F' },
  rowTitle: { ...Type.label, color: '#1C1B1F', marginTop: 1 },
  rowDate: { ...Type.caption, color: '#49454F', marginTop: 2 },
  body: { ...Type.body, color: palette.muted },
  scrim: { flex: 1, backgroundColor: '#25251655', alignItems: 'center', justifyContent: 'center', padding: 24 },
  modal: { width: '100%', maxWidth: 380, padding: 24, borderRadius: 24, backgroundColor: palette.white, gap: 12 },
  close: { backgroundColor: Colors.home, borderRadius: 12, padding: 15, minHeight: 48, alignItems: 'center' },
  closeText: { color: palette.white },
});
