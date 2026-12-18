import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { Fragment } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, Icon, ScreenScroll, SectionTitle } from '@/components/ui';
import { HealthTip } from '@/components/wellness/HealthTip';
import { mixedTips } from '@/data/principles';
import { useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { sectionOfHref, useRecents, type RecentItem } from '@/services/recents';
import { Colors, sectionById, type SectionId } from '@/theme';
import { Fonts, Type } from '@/typography';

/** `route` overrides the screen opened when it differs from the pillar id (e.g. talks-only screens). */
interface Talk {
  section: SectionId;
  route?: string;
  descriptionKey: StringKey;
}

const TALKS: Talk[] = [
  { section: 'nutrition', route: 'talks-nutrition', descriptionKey: 'talks_desc_nutrition' },
  { section: 'workout', route: 'talks-workout', descriptionKey: 'talks_desc_workout' },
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

/** Pillars grouped by theme in summary cards, with the last video watched as a hero card. */
export default function TalksScreen() {
  const { t, language } = useI18n();
  const lastWatched = useRecents('talk')[0];

  return (
    <ScreenScroll background={COLOR}>
      <Text style={styles.intro}>{t('talks_intro')}</Text>

      {lastWatched && (
        <>
          <SectionTitle>{t('talks_continue')}</SectionTitle>
          <ContinueCard item={lastWatched} dateLabel={new Date(lastWatched.viewedAt).toLocaleDateString(language)} />
        </>
      )}

      <SectionTitle>{t('talks_topics')}</SectionTitle>
      <Card padding={0} style={styles.group}>
        {TALKS.map(({ section, route, descriptionKey }, index) => {
          const { id, color, icon, labelKey } = sectionById(section);
          return (
            <Fragment key={id}>
              {index > 0 && <View style={styles.divider} />}
              <Pressable
                role="link"
                aria-label={`${t(labelKey)}. ${t(descriptionKey)}`}
                onPress={() => router.navigate({ pathname: `/${route ?? id}`, params: { from: 'talks' } } as Href)}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                <View style={[styles.tile, { backgroundColor: `${color}26` }]}>
                  <Icon icon={icon} size={28} color={color} />
                </View>
                <View style={styles.text}>
                  <Text style={styles.title}>{t(labelKey)}</Text>
                  <Text style={styles.description}>{t(descriptionKey)}</Text>
                </View>
                <MaterialIcons name="chevron-right" size={24} color="#79747E" />
              </Pressable>
            </Fragment>
          );
        })}
      </Card>

      <HealthTip hintKeys={HINTS} extraTips={TIPS} variant="light" color={COLOR} />
    </ScreenScroll>
  );
}

function ContinueCard({ item, dateLabel }: { item: RecentItem; dateLabel: string }) {
  const { t } = useI18n();
  const color = sectionById(sectionOfHref(item.href) ?? 'talks').color;

  return (
    <Pressable
      role="link"
      aria-label={item.title}
      onPress={() => router.navigate(item.href as Href)}
      style={({ pressed }) => [styles.continueWrap, pressed && styles.pressed]}>
      <Card padding={0} style={styles.continueCard}>
        <View style={styles.header}>
          <Image
            source={{ uri: `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg` }}
            alt=""
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
          />
          <View style={styles.overlay}>
            <Text style={styles.type}>{item.category}</Text>
            <Text style={styles.heroTitle} numberOfLines={3}>
              {item.title}
            </Text>
            <View style={[styles.play, { backgroundColor: color }]}>
              <MaterialCommunityIcons name="play" size={30} color={Colors.white} />
            </View>
          </View>
        </View>
        <View style={styles.body}>
          <Text style={styles.description}>{dateLabel}</Text>
          <View style={[styles.resume, { borderColor: color }]}>
            <MaterialIcons name="play-circle-outline" size={18} color={color} />
            <Text style={[styles.resumeText, { color }]}>{t('talks_continue')}</Text>
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  intro: { fontFamily: Fonts.heading, fontSize: 20, lineHeight: 28, color: '#FFFFFF', marginHorizontal: 4, marginBottom: 24 },
  group: { marginBottom: 24 },
  divider: { height: 1, backgroundColor: 'rgba(0, 0, 0, 0.06)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, minHeight: 80 },
  pressed: { opacity: 0.8 },
  tile: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  title: { ...Type.bodyStrong, color: '#1C1B1F' },
  description: { ...Type.caption, color: '#49454F', marginTop: 2 },
  continueWrap: { marginBottom: 24 },
  continueCard: { overflow: 'hidden' },
  header: { height: 200, backgroundColor: Colors.hintCardBg },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0, 0, 0, 0.376)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  type: { ...Type.eyebrow, color: 'rgba(255, 255, 255, 0.85)' },
  heroTitle: { ...Type.lead, color: Colors.white, textAlign: 'center', marginTop: 4 },
  play: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginTop: 14, boxShadow: '0px 3px 8px rgba(0, 0, 0, 0.3)' },
  body: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  resume: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 14 },
  resumeText: { ...Type.label },
});
