import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { YouTubeEmbed } from '@/components/media/YouTubeEmbed';
import { Card, DayBar, ScreenScroll, SectionTitle } from '@/components/ui';
import type { ChecklistVideo } from '@/components/wellness/ChecklistScreen';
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
import { Colors, sectionById } from '@/theme';
import { Type } from '@/typography';
import { readableOnWhite } from '@/utils/colors';
import { parseDate } from '@/utils/dates';
import { successFeedback } from '@/utils/haptics';
import { cleanVideoTitle } from '@/utils/titles';

const COLOR = Colors.workout;

/** A different video each day, the same one all day. */
function videoOfDay(videos: ChecklistVideo[], date: string): ChecklistVideo {
  const day = parseDate(date);
  const number = Math.round(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86_400_000);
  return videos[number % videos.length];
}

/** The exercise page: today's workout, one video of each kind, then the short videos. */
export default function WorkoutScreen() {
  const { t } = useI18n();
  const date = useDateParam();
  const { video: wantedVideo } = useLocalSearchParams<{ video?: string }>();
  const states = useHabitStates(WORKOUT_ITEMS, date);
  const watched = useWatched();
  const [playingId, setPlayingId] = useState(wantedVideo);
  const [width, setWidth] = useState(0);
  const wide = width >= 560;

  const remember = (id: string, title: string) =>
    recordRecent({ id, kind: 'workout', title, category: t(sectionById('workout').labelKey), href: videoHref('/workout', id), categoryHref: '/workout' });

  return (
    <ScreenScroll background={COLOR}>
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        <DayBar date={date} color={COLOR} calendarSection="workout" />

        <SectionTitle>
          {`${t('workout_today_title')} · ${t('habits_count', states.filter(([done]) => done).length, states.length)}`}
        </SectionTitle>
        <View style={styles.plan}>
          {WORKOUT_ITEMS.map((item, index) => {
            const [done, setDone] = states[index];
            // "Continue watching" may point to a video that isn't today's: show it in its own kind.
            const video = item.videos.find((v) => v.id === wantedVideo) ?? videoOfDay(DAILY_WORKOUTS[item.prefix].flatMap((id) => item.videos.filter((v) => v.id === id)), date);
            const title = cleanVideoTitle(video.title ?? '');
            return (
              <Card key={item.prefix} style={[styles.card, wide ? styles.cardWide : styles.cardFull]}>
                <View style={styles.head}>
                  <MaterialIcons name={item.icon} size={20} color={readableOnWhite(COLOR)} />
                  <Text style={[styles.kind, { color: readableOnWhite(COLOR) }]}>{t(item.tabKey)}</Text>
                  {done && <MaterialIcons name="check-circle" size={20} color={readableOnWhite(COLOR)} aria-label={t('habit_done')} />}
                </View>
                {playingId === video.id ? (
                  <YouTubeEmbed
                    videoId={video.id}
                    autoplay
                    onWatched={() => {
                      watched.mark(video.id);
                      if (done) return;
                      successFeedback();
                      setDone(true);
                    }}
                  />
                ) : (
                  <Pressable
                    role="button"
                    aria-label={t('a11y_play_video_named', title)}
                    onPress={() => {
                      setPlayingId(video.id);
                      remember(video.id, video.title ?? title);
                    }}
                    style={({ pressed }) => [styles.thumb, pressed && { opacity: 0.8 }]}>
                    <Image source={{ uri: `https://i.ytimg.com/vi/${video.id}/mqdefault.jpg` }} alt="" style={StyleSheet.absoluteFill} contentFit="cover" />
                    <MaterialIcons name="play-circle-filled" size={48} color="#FFFFFF" />
                  </Pressable>
                )}
                <Text style={styles.title} numberOfLines={2}>
                  {title}
                </Text>
                {!!video.minutes && <Text style={styles.minutes}>{video.minutes} min</Text>}
              </Card>
            );
          })}
        </View>

        <VideoRow
          title={t('shorts_title')}
          videos={shortVideos}
          color={COLOR}
          wantedId={wantedVideo}
          onPlay={(video) => remember(video.id, video.title ?? '')}
          portrait
        />

        <HealthTip hintKeys={WORKOUT_HINTS} section="workout" variant="light" color={COLOR} />
      </View>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  plan: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 4 },
  card: { marginBottom: 12, gap: 8 },
  cardFull: { width: '100%' },
  cardWide: { width: '49%' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  kind: { ...Type.bodyStrong, flex: 1, textTransform: 'uppercase' },
  thumb: { width: '100%', aspectRatio: 16 / 9, borderRadius: 16, overflow: 'hidden', backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' },
  title: { ...Type.label, color: '#1C1B1F' },
  minutes: { ...Type.caption, color: '#49454F', marginTop: -4 },
});
