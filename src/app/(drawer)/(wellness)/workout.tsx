import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { YouTubeEmbed } from '@/components/media/YouTubeEmbed';
import { Card, DayBar, ScreenScroll, SectionTitle } from '@/components/ui';
import type { ChecklistItem, ChecklistVideo } from '@/components/wellness/ChecklistScreen';
import { HealthTip } from '@/components/wellness/HealthTip';
import { VideoRow } from '@/components/wellness/VideoRow';
import { DAILY_WORKOUTS } from '@/data/workoutDaily';
import { WORKOUT_HINTS, WORKOUT_ITEMS } from '@/data/workoutItems';
import { shortVideos } from '@/data/workoutVideos';
import { useDateParam } from '@/hooks/useDateParam';
import { useHabitStates } from '@/hooks/useHabits';
import { useWatched } from '@/hooks/useWatched';
import { useI18n } from '@/i18n';
import { recordRecent, videoHref } from '@/services/recents';
import { dailyKey, useStoredNumber } from '@/services/storage';
import { Colors, sectionById } from '@/theme';
import { Type } from '@/typography';
import { readableOnWhite } from '@/utils/colors';
import { parseDate } from '@/utils/dates';
import { successFeedback } from '@/utils/haptics';
import { cleanVideoTitle } from '@/utils/titles';

const COLOR = Colors.workout;

/** A different video each day, the same one all day. `swaps` moves on to the following ones. */
function videoOfDay(videos: ChecklistVideo[], date: string, swaps: number): ChecklistVideo {
  const day = parseDate(date);
  const number = Math.round(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86_400_000);
  return videos[(number + swaps) % videos.length];
}

interface WorkoutRowProps {
  item: ChecklistItem;
  date: string;
  state: readonly [boolean, (done: boolean) => void];
  wantedVideo?: string;
  playingId?: string;
  onPlay: (id: string | undefined, title?: string) => void;
  onWatched: (id: string) => void;
  divided: boolean;
}

/** One kind of exercise: thumbnail, title and a button to get another video. The player opens in the row. */
function WorkoutRow({ item, date, state, wantedVideo, playingId, onPlay, onWatched, divided }: WorkoutRowProps) {
  const { t } = useI18n();
  const [done, setDone] = state;
  const [swaps, setSwaps] = useStoredNumber(dailyKey(`workout_swap_${item.prefix}`, date));
  const [swappedAway, setSwappedAway] = useState<string>();

  // "Continue watching" may point to a video that isn't today's: show it in its own kind until it is swapped.
  const wanted = wantedVideo === swappedAway ? undefined : item.videos.find((v) => v.id === wantedVideo);
  const daily = DAILY_WORKOUTS[item.prefix].flatMap((id) => item.videos.filter((v) => v.id === id));
  const video = wanted ?? videoOfDay(daily, date, swaps);
  const title = cleanVideoTitle(video.title ?? '');
  const playing = playingId === video.id;
  const play = () => onPlay(video.id, video.title ?? title);

  const info = (
    <View style={styles.info}>
      <View style={styles.head}>
        <MaterialIcons name={item.icon} size={18} color={readableOnWhite(COLOR)} />
        <Text style={[styles.kind, { color: readableOnWhite(COLOR) }]}>{t(item.tabKey)}</Text>
        {done && <MaterialIcons name="check-circle" size={18} color={readableOnWhite(COLOR)} aria-label={t('habit_done')} />}
      </View>
      <Text style={styles.title} numberOfLines={3}>
        {title}
      </Text>
      {!!video.minutes && <Text style={styles.minutes}>{video.minutes} min</Text>}
    </View>
  );

  const swap = (
    <Pressable
      role="button"
      aria-label={`${t('workout_swap')}: ${t(item.tabKey)}`}
      onPress={() => {
        setSwappedAway(wantedVideo);
        setSwaps(swaps + 1);
        if (playing) onPlay(undefined);
      }}
      style={({ pressed }) => [styles.swap, pressed && { opacity: 0.6 }]}>
      <MaterialIcons name="autorenew" size={24} color={readableOnWhite(COLOR)} />
      <Text style={[styles.swapLabel, { color: readableOnWhite(COLOR) }]}>{t('workout_swap_short')}</Text>
    </Pressable>
  );

  return (
    <View style={[styles.row, divided && styles.divided]}>
      {playing && (
        <YouTubeEmbed
          videoId={video.id}
          autoplay
          onWatched={() => {
            onWatched(video.id);
            if (done) return;
            successFeedback();
            setDone(true);
          }}
        />
      )}
      <View style={styles.line}>
        {!playing && (
          <Pressable
            role="button"
            aria-label={t('a11y_play_video_named', title)}
            onPress={play}
            style={({ pressed }) => [styles.thumb, pressed && { opacity: 0.8 }]}>
            <Image source={{ uri: `https://i.ytimg.com/vi/${video.id}/mqdefault.jpg` }} alt="" style={StyleSheet.absoluteFill} contentFit="cover" />
            <MaterialIcons name="play-circle-filled" size={32} color="#FFFFFF" />
          </Pressable>
        )}
        {info}
        {swap}
      </View>
    </View>
  );
}

/** The exercise page: today's workout, one video of each kind, then the short videos. */
export default function WorkoutScreen() {
  const { t } = useI18n();
  const date = useDateParam();
  const { video: wantedVideo } = useLocalSearchParams<{ video?: string }>();
  const states = useHabitStates(WORKOUT_ITEMS, date);
  const watched = useWatched();
  const [playingId, setPlayingId] = useState(wantedVideo);

  const remember = (id: string, title: string) =>
    recordRecent({ id, kind: 'workout', title, category: t(sectionById('workout').labelKey), href: videoHref('/workout', id), categoryHref: '/workout' });

  return (
    <ScreenScroll background={COLOR}>
      <DayBar date={date} color={COLOR} calendarSection="workout" />

      <SectionTitle>
        {`${t('workout_today_title')} · ${t('habits_count', states.filter(([done]) => done).length, states.length)}`}
      </SectionTitle>
      <Card style={styles.plan}>
        {WORKOUT_ITEMS.map((item, index) => (
          <WorkoutRow
            key={item.prefix}
            item={item}
            date={date}
            state={states[index]}
            wantedVideo={wantedVideo}
            playingId={playingId}
            onPlay={(id, title) => {
              setPlayingId(id);
              if (id) remember(id, title ?? '');
            }}
            onWatched={watched.mark}
            divided={index > 0}
          />
        ))}
      </Card>

      <VideoRow
        title={t('shorts_title')}
        videos={shortVideos}
        color={COLOR}
        wantedId={wantedVideo}
        onPlay={(video) => remember(video.id, video.title ?? '')}
        portrait
      />

      <HealthTip hintKeys={WORKOUT_HINTS} section="workout" variant="light" color={COLOR} />
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  plan: { marginBottom: 16 },
  row: { paddingVertical: 10, gap: 10 },
  divided: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#CAC4D0' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumb: { width: '28%', maxWidth: 160, aspectRatio: 16 / 9, borderRadius: 10, overflow: 'hidden', backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 2 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kind: { ...Type.bodyStrong, textTransform: 'uppercase' },
  title: { ...Type.label, color: '#1C1B1F' },
  minutes: { ...Type.caption, color: '#49454F' },
  swap: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  swapLabel: { ...Type.caption },
});
