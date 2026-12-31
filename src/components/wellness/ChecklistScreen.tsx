import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, usePathname } from 'expo-router';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DayBar, ScreenScroll, SectionTitle } from '@/components/ui';
import { useDateParam } from '@/hooks/useDateParam';
import { useHabitStates } from '@/hooks/useHabits';
import { useWatched } from '@/hooks/useWatched';
import { useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { recordRecent, videoHref, type RecentKind } from '@/services/recents';
import { useStoredString } from '@/services/storage';
import { Colors, sectionById, type SectionId } from '@/theme';
import { Type } from '@/typography';
import { onColor, readableOnWhite } from '@/utils/colors';
import { parseDate } from '@/utils/dates';
import { cleanVideoTitle } from '@/utils/titles';
import { dayOfYear, episodeNumbers, rotateByDay, unwatchedFirst } from '@/utils/videoOrder';
import { successFeedback } from '@/utils/haptics';
import { HealthTip, type HintVariant } from './HealthTip';
import { VideoRow } from './VideoRow';

const GREY = '#79747E';

export interface ChecklistItem {
  /** Short name and icon for the category tab. */
  tabKey: StringKey;
  icon: ComponentProps<typeof MaterialIcons>['name'];
  /** Preference prefix; stored as `<prefix>_<dd-MM-yyyy>`. */
  prefix: string;
  labelKey: StringKey;
  /** Shown with the most specific videos first. */
  videos: ChecklistVideo[];
}

export interface ChecklistVideo {
  id: string;
  /** YouTube oEmbed title; also used for the player accessibility label. */
  title?: string;
  minutes?: number;
  /** An upright short: it plays in a tall player. */
  vertical?: boolean;
  /** Filter of the "short exercises" row on the Exercício tab. */
  group?: 'strength' | 'cardio' | 'stretch' | 'light';
  /** Second where the exercise begins, so the introduction can be skipped. Only set when the video says so (YouTube chapters). */
  start?: number;
}

// Series and overview videos ("8 remédios naturais", "Segredinhos de Saúde"...) cover the whole pillar, not one habit.
const GENERIC_TITLE = /segredinhos|(oito|8)\s+rem[eé]dios|oito\s+h[aá]bitos|sa[uú]de com estilo|s[eé]rie 8|treinamento feira|centen[aá]rio|\(rede newstart\)|vida e sa[uú]de na ama|viva com esperan[cç]a/i;

/** Habit-specific videos first, generic pillar overviews last; the original order is kept inside each group. */
export function orderBySpecificity(videos: ChecklistItem['videos']): ChecklistItem['videos'] {
  const isGeneric = (v: ChecklistItem['videos'][number]) => typeof v !== 'string' && !!v.title && GENERIC_TITLE.test(v.title);
  return [...videos.filter((v) => !isGeneric(v)), ...videos.filter(isGeneric)];
}

interface Props {
  section: SectionId;
  hintKeys: StringKey[];
  hintVariant: HintVariant;
  items: ChecklistItem[];
  /** Workout/Temperance use the dark navy "pro max" look. */
  dark?: boolean;
  header?: ReactNode;
  /** Shown after the last item. */
  footer?: ReactNode;
  /** Length on each thumbnail and a bar with the videos already watched (needs `minutes` on the videos). */
  videoDetails?: boolean;
  /**
   * Orders the videos of each tab by day: today's number in the year picks the first one, then the rest follow and
   * start over after the last. Videos not yet watched come first (fixed when the tab opens), and videos that share
   * a title are numbered ("Title · 3 de 11").
   */
  dailyPlaylist?: boolean;
}

const NO_VIDEOS_SEEN: ReadonlySet<string> = new Set();

/** Shared layout of the topic screens: one card with a tab per item and that item's videos side by side. */
export function ChecklistScreen({ section, hintKeys, hintVariant, items, dark = false, header, footer, videoDetails = false, dailyPlaylist = false }: Props) {
  const { t } = useI18n();
  const date = useDateParam();
  const color = sectionById(section).color;
  const pathname = usePathname();
  const { video: wantedVideo } = useLocalSearchParams<{ video?: string }>();
  // Exercise videos watched on the Exercício tab are "exercises"; every other video is a talk.
  const kind: RecentKind = section === 'workout' && !pathname.startsWith('/talks') ? 'workout' : 'talk';
  const category = t(sectionById(section).labelKey);
  // The calendar returns to `/<section>`, which does not exist for the talks-only screens.
  const calendarSection = pathname.startsWith('/talks') ? undefined : section;

  // The last tab is remembered. The key must not use `pathname`, which changes while this screen stays mounted.
  const [savedTab, setSavedTab] = useStoredString(`last_tab_${items[0].prefix}`);
  // "Continue watching" opens the tab that holds the video.
  const [tab, setTab] = useState(() => items.find((item) => item.videos.some((v) => v.id === wantedVideo))?.prefix);
  const current = items.find((item) => item.prefix === (tab ?? savedTab)) ?? items[0];

  const watched = useWatched();
  // Which videos were already watched when this tab (and day) opened: the order must not move while one is playing.
  const orderKey = `${current.prefix}:${date}`;
  const [seenAtOpen, setSeenAtOpen] = useState<{ key: string; ids: ReadonlySet<string> }>();
  if (dailyPlaylist && watched.ready && seenAtOpen?.key !== orderKey) {
    setSeenAtOpen({ key: orderKey, ids: new Set(watched.ids) });
  }
  const orderFixed = seenAtOpen?.key === orderKey;

  const states = useHabitStates(items, date);
  const ticks = items.map((item, index) => {
    const [done, setDone] = states[index];
    return { done, setDone };
  });
  const total = ticks.length;
  const count = ticks.filter((tick) => tick.done).length;
  const ink = readableOnWhite(color);
  const currentTick = ticks[items.indexOf(current)];

  // A habit is ticked by watching one of its videos, never by hand.
  const completeCurrent = () => {
    if (currentTick.done) return;
    successFeedback();
    currentTick.setDone(true);
  };

  const specific = orderBySpecificity(current.videos);
  let shown = specific;
  if (dailyPlaylist) {
    const episodes = episodeNumbers(current.videos, (title) => cleanVideoTitle(title));
    const named = specific.map((video) => {
      const episode = episodes.get(video.id);
      return episode ? { ...video, title: t('video_episode', cleanVideoTitle(video.title ?? ''), episode.n, episode.total) } : video;
    });
    shown = unwatchedFirst(rotateByDay(named, dayOfYear(parseDate(date))), orderFixed && seenAtOpen ? seenAtOpen.ids : NO_VIDEOS_SEEN);
  }

  const remember = (videoId: string, videoTitle?: string) =>
    recordRecent({
      id: videoId,
      kind,
      title: videoTitle ?? t(current.labelKey),
      category,
      href: videoHref(pathname, videoId),
      categoryHref: pathname,
    });

  return (
    <ScreenScroll background={dark ? Colors.darkNavyBg : color}>
      <View>
        <DayBar date={date} color={color} calendarSection={calendarSection} />
        {header}
        <SectionTitle color={dark ? Colors.textMiddle : undefined}>
          {`${t('habits_title')} · ${t('habits_count', count, total)}`}
        </SectionTitle>
        <VideoRow
          key={`${current.prefix}:${wantedVideo ?? ''}:${orderFixed}`}
          title={t(current.labelKey)}
          videos={shown}
          color={color}
          wantedId={wantedVideo}
          durationBadge={videoDetails}
          showProgress={videoDetails}
          onPlay={(video) => remember(video.id, video.title)}
          onWatched={completeCurrent}
          tabs={
            <>
              <View style={styles.track}>
                <View style={[styles.fill, { backgroundColor: color, width: `${(count / total) * 100}%` }]} />
              </View>
              <View role="tablist" style={styles.tabs}>
                {items.map((item, index) => {
                  const selected = item.prefix === current.prefix;
                  const tick = ticks[index];
                  // Grey until a video of this item has been watched today.
                  const pending = !tick.done;
                  return (
                    <Pressable
                      key={item.prefix}
                      role="tab"
                      aria-selected={selected}
                      aria-label={tick.done ? `${t(item.tabKey)}. ${t('habit_done')}` : t(item.tabKey)}
                      onPress={() => {
                        setTab(item.prefix);
                        setSavedTab(item.prefix);
                      }}
                      style={({ pressed }) => [
                        styles.tab,
                        selected && { backgroundColor: pending ? '#F1F0F2' : `${color}1F`, borderColor: pending ? GREY : color },
                        pressed && { opacity: 0.7 },
                      ]}>
                      <MaterialIcons name={item.icon} size={24} color={pending ? GREY : color} />
                      <Text style={[styles.tabText, selected && { color: ink }, !pending && { color: ink }, pending && { color: GREY }]}>{t(item.tabKey)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          }
        />
        {count === total && (
          <View style={styles.allDone} role="status" aria-live="polite">
            <MaterialIcons name="celebration" size={22} color={onColor(dark ? Colors.darkNavyBg : color)} />
            <Text style={[styles.allDoneText, { color: onColor(dark ? Colors.darkNavyBg : color) }]}>{t('habits_all_done')}</Text>
          </View>
        )}
        {footer}
        <HealthTip hintKeys={hintKeys} section={section} variant={hintVariant} color={color} />
      </View>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 6 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 56, paddingVertical: 6, borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(0, 0, 0, 0.1)' },
  tabText: { ...Type.micro, color: '#49454F', textAlign: 'center' },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(0, 0, 0, 0.08)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  allDone: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: -4, marginBottom: 20, paddingHorizontal: 4 },
  allDoneText: { ...Type.bodyStrong, flex: 1 },
});
