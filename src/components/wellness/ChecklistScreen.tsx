import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, usePathname } from 'expo-router';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { DayBar, ScreenScroll, SectionTitle } from '@/components/ui';
import { useTickAnimation } from '@/components/ui/useTickAnimation';
import { useDateParam } from '@/hooks/useDateParam';
import { useHabitStates } from '@/hooks/useHabits';
import { useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { recordRecent, videoHref, type RecentKind } from '@/services/recents';
import { Colors, sectionById, type SectionId } from '@/theme';
import { Type } from '@/typography';
import { onColor, readableOnWhite } from '@/utils/colors';
import { successFeedback, tapFeedback } from '@/utils/haptics';
import { HealthTip, type HintVariant } from './HealthTip';
import { VideoRow } from './VideoRow';

export interface ChecklistItem {
  /** Short name and icon for the category tab. */
  tabKey: StringKey;
  icon: ComponentProps<typeof MaterialIcons>['name'];
  /** Preference prefix; stored as `<prefix>_<dd-MM-yyyy>`. */
  prefix: string;
  labelKey: StringKey;
  /** Shown with the most specific videos first. */
  videos: ChecklistVideo[];
  /** No daily tick for this item. */
  noTick?: boolean;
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
  sectionTitleKey: StringKey;
  items: ChecklistItem[];
  /** Workout/Temperance use the dark navy "pro max" look. */
  dark?: boolean;
  header?: ReactNode;
  /** Daily ticks on the tabs. Off where the screen has its own log (exercise, sunlight). */
  habits?: boolean;
  /** Shown after the last item. */
  footer?: ReactNode;
}

/** Shared layout of the topic screens: one card with a tab per item and that item's videos side by side. */
export function ChecklistScreen({ section, hintKeys, hintVariant, sectionTitleKey, items, dark = false, header, habits = true, footer }: Props) {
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

  // "Continue watching" opens the tab that holds the video.
  const [tab, setTab] = useState(() => items.find((item) => item.videos.some((v) => v.id === wantedVideo))?.prefix);
  const current = items.find((item) => item.prefix === tab) ?? items[0];

  const states = useHabitStates(items, date);
  const ticks = items.map((item, index) => {
    const [done, setDone] = states[index];
    return habits && !item.noTick ? { done, setDone } : undefined;
  });
  const total = ticks.filter(Boolean).length;
  const count = ticks.filter((tick) => tick?.done).length;
  // A single tick does not need a count or a progress bar.
  const progress = total > 1;
  const currentTick = ticks[items.indexOf(current)];
  const ink = readableOnWhite(color);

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
          {progress ? `${t('habits_title')} · ${t('habits_count', count, total)}` : t(habits ? 'videos_title' : sectionTitleKey)}
        </SectionTitle>
        <VideoRow
          key={`${current.prefix}:${wantedVideo ?? ''}`}
          title={t(current.labelKey)}
          videos={orderBySpecificity(current.videos)}
          color={color}
          wantedId={wantedVideo}
          onPlay={(video) => remember(video.id, video.title)}
          action={currentTick && <DoneButton checked={currentTick.done} onToggle={currentTick.setDone} color={color} label={t(current.labelKey)} />}
          tabs={
            <>
              {progress && (
                <View style={styles.track}>
                  <View style={[styles.fill, { backgroundColor: color, width: `${(count / total) * 100}%` }]} />
                </View>
              )}
              <View role="tablist" style={styles.tabs}>
                {items.map((item, index) => {
                  const selected = item.prefix === current.prefix;
                  const done = !!ticks[index]?.done;
                  return (
                    <Pressable
                      key={item.prefix}
                      role="tab"
                      aria-selected={selected}
                      aria-label={done ? `${t(item.tabKey)}. ${t('habit_done')}` : t(item.tabKey)}
                      onPress={() => setTab(item.prefix)}
                      style={({ pressed }) => [styles.tab, selected && { backgroundColor: `${color}1F`, borderColor: color }, pressed && { opacity: 0.7 }]}>
                      <View>
                        <MaterialIcons name={item.icon} size={24} color={color} />
                        {done && <MaterialIcons name="check-circle" size={16} color={ink} style={styles.badge} />}
                      </View>
                      <Text style={[styles.tabText, selected && { color: ink }]}>{t(item.tabKey)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          }
        />
        {progress && count === total && (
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

function DoneButton({ checked, onToggle, color, label }: { checked: boolean; onToggle: (next: boolean) => void; color: string; label: string }) {
  const { t } = useI18n();
  const { scale, ringStyle } = useTickAnimation(checked);
  const ink = checked ? onColor(color) : readableOnWhite(color);
  return (
    <Pressable
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onPress={() => {
        if (checked) tapFeedback();
        else successFeedback();
        onToggle(!checked);
      }}
      style={({ pressed }) => [styles.done, { borderColor: color }, checked && { backgroundColor: color }, pressed && { opacity: 0.7 }]}>
      <View>
        <Animated.View pointerEvents="none" style={[styles.ring, { borderColor: ink }, ringStyle]} />
        <Animated.View style={{ transform: [{ scale }] }}>
          <MaterialIcons name={checked ? 'check-circle' : 'radio-button-unchecked'} size={24} color={ink} />
        </Animated.View>
      </View>
      <Text style={[styles.doneText, { color: ink }]}>{t(checked ? 'habit_done' : 'habit_mark')}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 6 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 56, paddingVertical: 6, borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(0, 0, 0, 0.1)' },
  tabText: { ...Type.micro, color: '#49454F', textAlign: 'center' },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(0, 0, 0, 0.08)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  badge: { position: 'absolute', right: -11, top: -5, backgroundColor: '#FFFFFF', borderRadius: 8 },
  done: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, borderWidth: 1.5, borderRadius: 24, paddingHorizontal: 16 },
  doneText: { ...Type.bodyStrong },
  ring: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 12, borderWidth: 2 },
  allDone: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: -4, marginBottom: 20, paddingHorizontal: 4 },
  allDoneText: { ...Type.bodyStrong, flex: 1 },
});
