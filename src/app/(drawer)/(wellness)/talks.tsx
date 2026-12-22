import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, Icon, ScreenScroll, SectionTitle } from '@/components/ui';
import { HealthTip } from '@/components/wellness/HealthTip';
import { useDoneCount } from '@/components/wellness/HabitSummary';
import { HABIT_PREFIXES } from '@/data/habits';
import { mixedTips } from '@/data/principles';
import { useDateParam } from '@/hooks/useDateParam';
import { useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { sectionOfHref, useRecents, type RecentItem } from '@/services/recents';
import { cleanVideoTitle, relativeDay } from '@/utils/titles';
import { Colors, sectionById, type SectionId } from '@/theme';
import { Fonts, Type } from '@/typography';
import { readableOnWhite } from '@/utils/colors';

/**
 * `route` overrides the screen opened when it differs from the pillar id (talks-only screens).
 */
interface Talk {
  section: SectionId;
  route?: string;
  descriptionKey: StringKey;
}

const TALKS: Talk[] = [
  {
    section: 'nutrition',
    route: 'talks-nutrition',
    descriptionKey: 'talks_desc_nutrition',
  },
  {
    section: 'workout',
    route: 'talks-workout',
    descriptionKey: 'talks_desc_workout',
  },
  { section: 'water', descriptionKey: 'talks_desc_water' },
  { section: 'sun', descriptionKey: 'talks_desc_sun' },
  { section: 'air', descriptionKey: 'talks_desc_air' },
  { section: 'temperance', descriptionKey: 'talks_desc_temperance' },
  { section: 'rest', descriptionKey: 'talks_desc_rest' },
  { section: 'trust', descriptionKey: 'talks_desc_trust' },
];

const HINTS: StringKey[] = ['hint_nutr_1', 'hint_water_1', 'workout_hint_1', 'hint_rest_1', 'hint_trust_1'];
const TIPS = mixedTips();
const COLOR = sectionById('talks').color;
const GAP = 12;

/**
 * Talks hub: pick up where you left off, then a grid of topic cards that each show
 * today's progress, so the screen answers "what is here" and "what is left to do".
 */
export default function TalksScreen() {
  const { t, language } = useI18n();
  const lastWatched = useRecents('talk')[0];
  const [width, setWidth] = useState(0);
  const columns = width >= 560 ? 4 : 2;
  const cardWidth = width > 0 ? (width - GAP * (columns - 1)) / columns : '100%';

  return (
    <ScreenScroll background={COLOR}>
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        <Text style={styles.intro}>{t('talks_intro')}</Text>

        {lastWatched && (
          <>
            <SectionTitle>{t('talks_continue')}</SectionTitle>
            <ContinueCard item={lastWatched} dateLabel={relativeDay(lastWatched.viewedAt, language, { today: t('nutrition_today'), yesterday: t('date_yesterday') })} />
          </>
        )}

        <SectionTitle>{t('talks_topics')}</SectionTitle>
        <View style={styles.grid}>
          {TALKS.map((talk) => (
            <TopicCard key={talk.section} talk={talk} width={cardWidth} />
          ))}
        </View>

        <HealthTip hintKeys={HINTS} extraTips={TIPS} variant="light" color={COLOR} />
      </View>
    </ScreenScroll>
  );
}

function TopicCard({ talk, width }: { talk: Talk; width: number | `${number}%` }) {
  const { t } = useI18n();
  const date = useDateParam();
  const { id, color, icon, labelKey } = sectionById(talk.section);
  const done = useDoneCount(
    HABIT_PREFIXES[talk.section].map((prefix) => ({ prefix, label: '' })),
    date,
  );
  const total = HABIT_PREFIXES[talk.section].length;
  const complete = total > 0 && done === total;

  return (
    <Pressable
      role="link"
      aria-label={`${t(labelKey)}. ${t(talk.descriptionKey)}${total ? `. ${t('habits_count', done, total)}` : ''}`}
      onPress={() => router.navigate({ pathname: `/${talk.route ?? id}`, params: { from: 'talks' } } as Href)}
      style={({ pressed }) => [{ width }, pressed && styles.pressed]}>
      <Card padding={0} style={styles.topic}>
        <View style={styles.topicBody}>
          <View style={[styles.tile, { backgroundColor: `${color}26` }]}>
            <Icon icon={icon} size={30} color={color} />
          </View>
          <Text style={styles.topicTitle}>{t(labelKey)}</Text>
          <Text style={styles.topicDescription}>{t(talk.descriptionKey)}</Text>
        </View>
        <View style={styles.topicFooter}>
          {total > 0 ? (
            <>
              <View style={styles.track}>
                <View style={[styles.fill, { backgroundColor: color, width: `${(done / total) * 100}%` }]} />
              </View>
              <View style={styles.footerRow}>
                <Text style={[styles.footerText, complete && { color: readableOnWhite(color) }]}>{t('habits_count', done, total)}</Text>
                {complete ? (
                  <MaterialIcons name="check-circle" size={18} color={color} />
                ) : (
                  <MaterialIcons name="chevron-right" size={20} color="#79747E" />
                )}
              </View>
            </>
          ) : (
            <View style={styles.footerRow}>
              <Text style={styles.footerText}>{t('talks_open')}</Text>
              <MaterialIcons name="chevron-right" size={20} color="#79747E" />
            </View>
          )}
        </View>
      </Card>
    </Pressable>
  );
}

function ContinueCard({ item, dateLabel }: { item: RecentItem; dateLabel: string }) {
  const { t } = useI18n();
  const color = sectionById(sectionOfHref(item.href) ?? 'talks').color;

  return (
    <Pressable
      role="link"
      aria-label={`${t('talks_continue')}: ${item.title}`}
      onPress={() => router.navigate(item.href as Href)}
      style={({ pressed }) => [styles.continueWrap, pressed && styles.pressed]}>
      <Card padding={0} style={styles.continueCard}>
        <View style={styles.thumb}>
          <Image
            source={{ uri: `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg` }}
            alt=""
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
          />
          <View style={styles.thumbOverlay}>
            <View style={[styles.play, { backgroundColor: color }]}>
              <MaterialCommunityIcons name="play" size={24} color={Colors.white} />
            </View>
          </View>
        </View>
        <View style={styles.continueText}>
          <Text style={[styles.eyebrow, { color: readableOnWhite(color) }]}>{item.category}</Text>
          <Text style={styles.continueTitle} numberOfLines={2}>{cleanVideoTitle(item.title, true)}</Text>
          <Text style={styles.date}>{dateLabel}</Text>
        </View>
        <MaterialIcons name="chevron-right" size={24} color="#79747E" style={styles.continueChevron} />
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  intro: { fontFamily: Fonts.heading, fontSize: 20, lineHeight: 28, color: '#FFFFFF', marginHorizontal: 4, marginBottom: 24 },
  pressed: { opacity: 0.85 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, marginBottom: 24 },
  topic: { flex: 1 },
  topicBody: { padding: 16, flex: 1 },
  tile: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  topicTitle: { ...Type.bodyStrong, color: '#1C1B1F' },
  topicDescription: { ...Type.caption, color: '#49454F', marginTop: 4 },
  topicFooter: { paddingHorizontal: 16, paddingBottom: 14, paddingTop: 2, gap: 8 },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(0, 0, 0, 0.08)', overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 24 },
  footerText: { ...Type.label, color: '#49454F' },
  continueWrap: { marginBottom: 24 },
  continueCard: { flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  thumb: { width: 128, alignSelf: 'stretch', minHeight: 92, backgroundColor: Colors.hintCardBg },
  thumbOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0, 0, 0, 0.3)', alignItems: 'center', justifyContent: 'center' },
  play: { width: 44, height: 44, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  continueText: { flex: 1, paddingHorizontal: 14, paddingVertical: 12 },
  eyebrow: { ...Type.eyebrow },
  continueTitle: { ...Type.bodyStrong, color: '#1C1B1F', marginTop: 2 },
  date: { ...Type.caption, color: '#49454F', marginTop: 4 },
  continueChevron: { marginRight: 10 },
});
