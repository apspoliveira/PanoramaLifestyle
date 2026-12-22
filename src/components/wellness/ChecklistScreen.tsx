import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, usePathname } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useDateParam } from '@/hooks/useDateParam';
import { useWatched } from '@/hooks/useWatched';
import { useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { recordRecent, videoHref, type RecentKind } from '@/services/recents';
import { dailyKey, useStoredBool } from '@/services/storage';
import { cleanVideoTitle } from '@/utils/titles';
import { Type } from '@/typography';
import { Colors, sectionById, type SectionId } from '@/theme';
import { HealthTip, type HintVariant } from './HealthTip';
import { VideoCard } from '@/components/pillar';
import { Card, Checkbox, DayBar, ScreenScroll, SectionTitle } from '@/components/ui';
import { HabitSummary } from './HabitSummary';
import { VideoList } from './VideoList';
import { readableOnWhite } from '@/utils/colors';

export interface ChecklistItem {
  /** Preference prefix; stored as `<prefix>_<dd-MM-yyyy>`. */
  prefix: string;
  labelKey: StringKey;
  /** The most specific video is shown first; "Outro vídeo" goes through the rest in order. */
  videos: (string | ChecklistVideo)[];
}

export interface ChecklistVideo {
  id: string;
  /** YouTube oEmbed title; also used for the player accessibility label. */
  title?: string;
  minutes?: number;
}

// Series and overview videos ("8 remédios naturais", "Segredinhos de Saúde"...) cover the whole pillar, not one habit.
const GENERIC_TITLE = /segredinhos|(oito|8)\s+rem[eé]dios|oito\s+h[aá]bitos|sa[uú]de com estilo|s[eé]rie 8|treinamento feira|centen[aá]rio|\(rede newstart\)|vida e sa[uú]de na ama|viva com esperan[cç]a/i;

/** Habit-specific videos first, generic pillar overviews last; the original order is kept inside each group. */
export function orderBySpecificity(videos: ChecklistItem['videos']): ChecklistItem['videos'] {
  const isGeneric = (v: ChecklistItem['videos'][number]) => typeof v !== 'string' && !!v.title && GENERIC_TITLE.test(v.title);
  return [...videos.filter((v) => !isGeneric(v)), ...videos.filter(isGeneric)];
}

function videoKey(v: ChecklistItem['videos'][number] | undefined) {
  return typeof v === 'string' ? v : v?.id;
}

/** "Outro vídeo" walks down the ordered list and wraps around. */
function pickNext(videos: ChecklistItem['videos'], current: ChecklistItem['videos'][number] | undefined) {
  const index = videos.findIndex((v) => videoKey(v) === videoKey(current));
  return videos[(index + 1) % videos.length] ?? current;
}

function pickFirstVideo(videos: ChecklistItem['videos'], wanted?: string): string | ChecklistVideo | undefined {
  if (videos.length === 0) return undefined;
  const requested = wanted ? videos.find((v) => videoKey(v) === wanted) : undefined;
  return requested ?? videos[0];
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
  /** Show the habits summary card above the videos (the exercise screen has its own summary). */
  habitSummary?: boolean;
  /** Shown after the last item. */
  footer?: ReactNode;
  /** Adds the "see all videos" list under each player. */
  browse?: boolean;
  /** Off on screens without daily tick boxes. */
  tickable?: boolean;
}

/** Shared layout of the Workout, Temperance, Air, Rest and Trust fragments. */
export function ChecklistScreen({
  section,
  hintKeys,
  hintVariant,
  sectionTitleKey,
  items,
  dark = false,
  header,
  habitSummary = true,
  footer,
  browse = false,
  tickable = true,
}: Props) {
  const { t } = useI18n();
  const date = useDateParam();
  const color = sectionById(section).color;
  const pathname = usePathname();
  const { video: wantedVideo } = useLocalSearchParams<{ video?: string }>();
  // Exercise videos watched on the Exercício tab are "exercises"; every other video is a talk.
  const kind: RecentKind = section === 'workout' && !pathname.startsWith('/talks') ? 'workout' : 'talk';
  const category = t(sectionById(section).labelKey);

  const [width, setWidth] = useState(0);
  const wide = width >= 560;
  // The calendar returns to `/<section>`, which does not exist for the talks-only screens.
  const calendarSection = pathname.startsWith('/talks') ? undefined : section;

  return (
    <ScreenScroll background={dark ? Colors.darkNavyBg : color}>
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        <DayBar date={date} color={color} calendarSection={calendarSection} />
        {header}
        {habitSummary && (
          <HabitSummary
            date={date}
            color={color}
            habits={items.map((item) => ({ prefix: item.prefix, label: t(item.labelKey) }))}
          />
        )}
        <SectionTitle color={dark ? Colors.textMiddle : undefined}>{t(habitSummary ? 'videos_title' : sectionTitleKey)}</SectionTitle>
        <View style={styles.grid}>
          {items.map((item) => (
            <View key={`${item.prefix}:${wantedVideo ?? ''}`} style={wide ? styles.cellWide : styles.cellFull}>
              <ChecklistItemCard
                storageKey={dailyKey(item.prefix, date)}
                label={t(item.labelKey)}
                videos={item.videos}
                wantedVideo={wantedVideo}
                color={color}
                dark={dark}
                showCheckbox={tickable && !habitSummary}
                browse={browse}
                onPlay={(videoId, videoTitle) =>
                  recordRecent({
                    id: videoId,
                    kind,
                    title: videoTitle ?? t(item.labelKey),
                    category,
                    href: videoHref(pathname, videoId),
                    categoryHref: pathname,
                  })
                }
              />
            </View>
          ))}
        </View>
        {footer}
        <HealthTip hintKeys={hintKeys} section={section} variant={hintVariant} color={color} />
      </View>
    </ScreenScroll>
  );
}

export function ChecklistItemCard({
  storageKey,
  label,
  videos,
  wantedVideo,
  color,
  dark,
  showCheckbox,
  onPlay,
  browse,
}: {
  storageKey: string;
  label: string;
  videos: ChecklistItem['videos'];
  wantedVideo?: string;
  color: string;
  dark: boolean;
  /** Off when the habits summary above already has the tick for this item. */
  showCheckbox: boolean;
  onPlay?: (videoId: string, videoTitle?: string) => void;
  browse?: boolean;
}) {
  const { t } = useI18n();
  const [checked, setChecked] = useStoredBool(storageKey);
  const ordered = useMemo(() => orderBySpecificity(videos), [videos]);
  const [video, setVideo] = useState(() => pickFirstVideo(ordered, wantedVideo));
  const videoId = typeof video === 'string' ? video : video?.id;
  const videoTitle = typeof video === 'string' ? undefined : video?.title;
  const minutes = typeof video === 'string' ? undefined : video?.minutes;
  const watched = useWatched();
  const seen = watched.has(videoId ?? '');
  // A video picked from the list starts right away.
  const [pickedId, setPickedId] = useState<string>();
  const listed = useMemo(() => ordered.filter((v): v is ChecklistVideo => typeof v !== 'string'), [ordered]);
  const cardBackground = dark ? Colors.proMaxCardBg : Colors.white;

  const checkbox = showCheckbox ? (
    <Checkbox
      checked={checked}
      onToggle={setChecked}
      color={color}
      label={label}
      labelStyle={{ color: dark ? Colors.textLow : readableOnWhite(color) }}
    />
  ) : (
    <Text style={[styles.itemTitle, { color: dark ? Colors.textLow : readableOnWhite(color) }]}>{label}</Text>
  );

  // Items without a video yet still show their checkbox.
  if (!videoId) {
    return <Card style={{ backgroundColor: cardBackground }}>{checkbox}</Card>;
  }

  return (
    <VideoCard
      autoPlay={videoId === pickedId}
      background={cardBackground}
      videoId={videoId}
      videoTitle={videoTitle}
      header={checkbox}
      onPlay={onPlay && (() => onPlay(videoId, videoTitle))}
      onWatched={() => watched.mark(videoId)}
      footer={
        <>
        <View style={styles.videoFooter}>
          {videoTitle ? (
            <Text numberOfLines={2} style={[styles.videoTitle, { flex: 1 }]}>
              {cleanVideoTitle(videoTitle)}
              {minutes ? ` · ${minutes} min` : ''}
            </Text>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          {videos.length > 1 && (
            <Pressable
              role="button"
              aria-label={t('video_other')}
              onPress={() => setVideo(pickNext(ordered, video))}
              style={({ pressed }) => [styles.otherVideo, { borderColor: dark ? Colors.textLow : color }, pressed && { opacity: 0.7 }]}>
              <MaterialIcons name="shuffle" size={18} color={dark ? Colors.textLow : color} />
              <Text style={[styles.otherVideoText, { color: dark ? Colors.textLow : readableOnWhite(color) }]}>{t('video_other')}</Text>
            </Pressable>
          )}
        </View>
        {browse && seen && (
          <View style={[styles.seen, { backgroundColor: `${color}1F` }]}>
            <MaterialIcons name="check-circle" size={18} color={color} />
            <Text style={[styles.otherVideoText, { color: readableOnWhite(color) }]}>{t('video_seen')}</Text>
          </View>
        )}
        {browse && listed.length > 1 && (
          <VideoList
            videos={listed}
            currentId={videoId}
            isWatched={watched.has}
            color={color}
            onSelect={(next) => {
              setPickedId(next.id);
              setVideo(next);
              onPlay?.(next.id, next.title);
            }}
          />
        )}
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 },
  cellFull: { width: '100%' },
  cellWide: { width: '48.5%' },
  videoFooter: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 },
  itemTitle: { ...Type.bodyStrong, textTransform: 'uppercase', marginBottom: 10 },
  videoTitle: { ...Type.caption, color: '#49454F' },
  otherVideo: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 12 },
  otherVideoText: { ...Type.label },
  seen: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 36, marginTop: 8, borderRadius: 18 },
});
