import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, usePathname } from 'expo-router';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DayBar, ScreenScroll, SectionTitle } from '@/components/ui';
import { useDateParam } from '@/hooks/useDateParam';
import { useHabitStates } from '@/hooks/useHabits';
import { useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { recordRecent, videoHref, type RecentKind } from '@/services/recents';
import { useStoredString } from '@/services/storage';
import { Colors, sectionById, type SectionId } from '@/theme';
import { Type } from '@/typography';
import { onColor, readableOnWhite } from '@/utils/colors';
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
  /** A tab to browse only: it is not a daily habit, so it is never ticked or counted. */
  extra?: boolean;
  /** Shown with the most specific videos first. */
  videos: ChecklistVideo[];
}

export interface ChecklistVideo {
  id: string;
  /** YouTube oEmbed title; also used for the player accessibility label. */
  title?: string;
  minutes?: number;
  /** A 16:9 clip in the short-videos row; the others there are vertical. */
  wide?: boolean;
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
}

/** Shared layout of the topic screens: one card with a tab per item and that item's videos side by side. */
export function ChecklistScreen({ section, hintKeys, hintVariant, items, dark = false, header, footer }: Props) {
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

  const states = useHabitStates(items, date);
  const ticks = items.map((item, index) => {
    const [done, setDone] = states[index];
    return { done, setDone };
  });
  const total = items.filter((item) => !item.extra).length;
  const count = ticks.filter((tick, index) => tick.done && !items[index].extra).length;
  const ink = readableOnWhite(color);
  const currentTick = ticks[items.indexOf(current)];

  // A habit is ticked by watching one of its videos, never by hand.
  const completeCurrent = () => {
    if (current.extra || currentTick.done) return;
    successFeedback();
    currentTick.setDone(true);
  };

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
          key={`${current.prefix}:${wantedVideo ?? ''}`}
          title={t(current.labelKey)}
          videos={orderBySpecificity(current.videos)}
          color={color}
          wantedId={wantedVideo}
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
                  const pending = !item.extra && !tick.done;
                  const tint = item.extra ? '#49454F' : pending ? GREY : color;
                  return (
                    <Pressable
                      key={item.prefix}
                      role="tab"
                      aria-selected={selected}
                      aria-label={tick.done && !item.extra ? `${t(item.tabKey)}. ${t('habit_done')}` : t(item.tabKey)}
                      onPress={() => {
                        setTab(item.prefix);
                        setSavedTab(item.prefix);
                      }}
                      style={({ pressed }) => [
                        styles.tab,
                        selected && { backgroundColor: pending || item.extra ? '#F1F0F2' : `${color}1F`, borderColor: tint },
                        pressed && { opacity: 0.7 },
                      ]}>
                      <MaterialIcons name={item.icon} size={24} color={tint} />
                      <Text style={[styles.tabText, { color: item.extra ? tint : pending ? GREY : ink }]}>{t(item.tabKey)}</Text>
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
