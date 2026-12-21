import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, usePathname } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useDateParam } from '@/hooks/useDateParam';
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

export interface ChecklistItem {
  /** Preference prefix; stored as `<prefix>_<dd-MM-yyyy>`. */
  prefix: string;
  labelKey: StringKey;
  /** One is chosen at random each time the screen opens. */
  videos: (string | ChecklistVideo)[];
}

export interface ChecklistVideo {
  id: string;
  /** YouTube oEmbed title; also used for the player accessibility label. */
  title?: string;
}

function pickDifferent(videos: ChecklistItem['videos'], current: ChecklistItem['videos'][number] | undefined) {
  const others = videos.filter((v) => v !== current);
  return others.length ? others[Math.floor(Math.random() * others.length)] : current;
}

function pickRandomVideo(videos: ChecklistItem['videos'], wanted?: string): string | ChecklistVideo | undefined {
  if (videos.length === 0) return undefined;
  const requested = wanted ? videos.find((v) => (typeof v === 'string' ? v : v.id) === wanted) : undefined;
  if (requested) return requested;
  return videos[Math.floor(Math.random() * videos.length)];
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
        <SectionTitle color={dark ? Colors.textMiddle : Colors.white}>{t(sectionTitleKey)}</SectionTitle>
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
                showCheckbox={!habitSummary}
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
}) {
  const { t } = useI18n();
  const [checked, setChecked] = useStoredBool(storageKey);
  const [video, setVideo] = useState(() => pickRandomVideo(videos, wantedVideo));
  const videoId = typeof video === 'string' ? video : video?.id;
  const videoTitle = typeof video === 'string' ? undefined : video?.title;
  const cardBackground = dark ? Colors.proMaxCardBg : Colors.white;

  const checkbox = showCheckbox ? (
    <Checkbox
      checked={checked}
      onToggle={setChecked}
      color={color}
      label={label}
      labelStyle={{ color: dark ? Colors.textLow : color }}
    />
  ) : (
    <Text style={[styles.itemTitle, { color: dark ? Colors.textLow : color }]}>{label}</Text>
  );

  // Items without a video yet still show their checkbox.
  if (!videoId) {
    return <Card style={{ backgroundColor: cardBackground }}>{checkbox}</Card>;
  }

  return (
    <VideoCard
      key={videoId}
      background={cardBackground}
      videoId={videoId}
      videoTitle={videoTitle}
      header={checkbox}
      onPlay={onPlay && (() => onPlay(videoId, videoTitle))}
      footer={
        <View style={styles.videoFooter}>
          {videoTitle ? (
            <Text numberOfLines={2} style={[styles.videoTitle, { flex: 1 }]}>
              {cleanVideoTitle(videoTitle)}
            </Text>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          {videos.length > 1 && (
            <Pressable
              role="button"
              aria-label={t('video_other')}
              onPress={() => setVideo(pickDifferent(videos, video))}
              style={({ pressed }) => [styles.otherVideo, { borderColor: dark ? Colors.textLow : color }, pressed && { opacity: 0.7 }]}>
              <MaterialIcons name="shuffle" size={18} color={dark ? Colors.textLow : color} />
              <Text style={[styles.otherVideoText, { color: dark ? Colors.textLow : color }]}>{t('video_other')}</Text>
            </Pressable>
          )}
        </View>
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
  otherVideo: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 12 },
  otherVideoText: { ...Type.label },
});
