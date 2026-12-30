import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { YouTubeEmbed } from '@/components/media/YouTubeEmbed';
import { Card, DayBar, ScreenScroll, SectionTitle } from '@/components/ui';
import type { ChecklistItem } from '@/components/wellness/ChecklistScreen';
import { HealthTip } from '@/components/wellness/HealthTip';
import { VideoPicker } from '@/components/wellness/VideoPicker';
import { VideoRow } from '@/components/wellness/VideoRow';
import { WORKOUT_HINTS, WORKOUT_ITEMS } from '@/data/workoutItems';
import { groupOf, pickPrefix, planFor } from '@/data/workoutPlan';
import { shortVideos } from '@/data/workoutVideos';
import { useDateParam } from '@/hooks/useDateParam';
import { useHabitStates } from '@/hooks/useHabits';
import { useSkipIntro } from '@/hooks/useSkipIntro';
import { useWatched } from '@/hooks/useWatched';
import { useI18n } from '@/i18n';
import { recordRecent, videoHref } from '@/services/recents';
import { dailyKey, useStoredString } from '@/services/storage';
import { Colors, sectionById } from '@/theme';
import { Type } from '@/typography';
import { readableOnWhite } from '@/utils/colors';
import { today } from '@/utils/dates';
import { successFeedback } from '@/utils/haptics';
import { cleanVideoTitle } from '@/utils/titles';

const COLOR = Colors.workout;

interface WorkoutRowProps {
  item: ChecklistItem;
  date: string;
  state: readonly [boolean, (done: boolean) => void];
  wantedVideo?: string;
  watched: { has: (id: string) => boolean };
  playingId?: string;
  onPlay: (id: string | undefined, title?: string) => void;
  onWatched: (id: string) => void;
  divided: boolean;
}

/** One kind of exercise: thumbnail, title and a button to choose another video. The player opens in the row. */
function WorkoutRow({ item, date, state, wantedVideo, watched, playingId, onPlay, onWatched, divided }: WorkoutRowProps) {
  const { t } = useI18n();
  const [skipIntro] = useSkipIntro();
  const [done, setDone] = state;
  // What was chosen from the list on this day; without a choice, the suggestion of the day.
  const [pickedId, setPickedId] = useStoredString(dailyKey(pickPrefix(item), date));
  const [picking, setPicking] = useState(false);
  const [pickedAway, setPickedAway] = useState<string>();

  const { choices, video: planned } = planFor(item, date, pickedId);
  // "Continue watching" may point to a video that isn't today's: show it until another one is chosen.
  const wanted = wantedVideo === pickedAway ? undefined : choices.find((v) => v.id === wantedVideo);
  const video = wanted ?? planned;
  const title = cleanVideoTitle(video.title ?? '');
  const playing = playingId === video.id;
  const seen = watched.has(video.id);
  const play = () => onPlay(video.id, video.title ?? title);

  const info = (
    <View style={styles.info}>
      <View style={styles.head}>
        <MaterialIcons name={item.icon} size={18} color={readableOnWhite(COLOR)} />
        <Text style={[styles.kind, { color: readableOnWhite(COLOR) }]}>{t(item.tabKey)}</Text>
        {done && (
          <View style={styles.done}>
            <MaterialIcons name="check" size={14} color="#FFFFFF" />
            <Text style={styles.doneText}>{t('workout_done')}</Text>
          </View>
        )}
      </View>
      <Text style={styles.title} numberOfLines={3}>
        {title}
      </Text>
      {!!video.minutes && <Text style={styles.minutes}>{video.minutes} min</Text>}
    </View>
  );

  const choose = (
    <Pressable
      role="button"
      aria-label={`${t('workout_choose')}: ${t(item.tabKey)}. ${t('workout_list_count', choices.length)}`}
      onPress={() => setPicking(true)}
      style={({ pressed }) => [styles.choose, pressed && { opacity: 0.6 }]}>
      <MaterialIcons name="format-list-bulleted" size={24} color={readableOnWhite(COLOR)} />
      <Text style={[styles.chooseLabel, { color: readableOnWhite(COLOR) }]}>{t('workout_choose_short')}</Text>
      <Text style={styles.chooseCount}>{t('workout_list_count', choices.length)}</Text>
    </Pressable>
  );

  return (
    <View style={[styles.row, divided && styles.divided, done && styles.rowDone]}>
      {playing && (
        <YouTubeEmbed
          videoId={video.id}
          autoplay
          start={skipIntro ? video.start : undefined}
          onWatched={() => {
            onWatched(video.id);
            if (done) return;
            successFeedback();
            setDone(true);
          }}
        />
      )}
      {playing && (
        <Pressable role="button" onPress={() => onPlay(undefined)} style={({ pressed }) => [styles.close, pressed && { opacity: 0.6 }]}>
          <MaterialIcons name="close" size={18} color={readableOnWhite(COLOR)} />
          <Text style={[styles.closeText, { color: readableOnWhite(COLOR) }]}>{t('video_close')}</Text>
        </Pressable>
      )}
      <View style={styles.line}>
        {!playing && (
          <Pressable
            role="button"
            aria-label={`${t('a11y_play_video_named', title)}${seen ? `. ${t('video_seen')}` : ''}`}
            onPress={play}
            style={({ pressed }) => [styles.thumb, pressed && { opacity: 0.8 }]}>
            <Image source={{ uri: `https://i.ytimg.com/vi/${video.id}/mqdefault.jpg` }} alt="" style={StyleSheet.absoluteFill} contentFit="cover" />
            <MaterialIcons name="play-circle-filled" size={32} color="#FFFFFF" />
            {seen && (
              <View style={styles.seen}>
                <Text style={styles.doneText}>{t('video_seen')}</Text>
              </View>
            )}
          </Pressable>
        )}
        {info}
        {choose}
      </View>
      {picking && (
        <VideoPicker
          title={t(item.labelKey)}
          videos={choices}
          selectedId={video.id}
          watched={watched}
          color={COLOR}
          onClose={() => setPicking(false)}
          onPick={(picked) => {
            setPicking(false);
            setPickedAway(wantedVideo);
            setPickedId(picked.id);
            onPlay(picked.id, picked.title);
          }}
        />
      )}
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
  // The last filter is remembered; "Continue watching" opens the one that holds the video.
  const [savedGroup, setSavedGroup] = useStoredString('last_tab_shorts');
  const [group, setGroup] = useState<string | undefined>(() => {
    const wanted = shortVideos.find((v) => v.id === wantedVideo);
    return wanted?.group;
  });
  const currentGroup = WORKOUT_ITEMS.find((item) => groupOf(item) === (group ?? savedGroup)) ?? WORKOUT_ITEMS[0];
  const doneCount = states.filter(([done]) => done).length;

  const remember = (id: string, title: string) =>
    recordRecent({ id, kind: 'workout', title, category: t(sectionById('workout').labelKey), href: videoHref('/workout', id), categoryHref: '/workout' });

  return (
    <ScreenScroll background={COLOR}>
      <DayBar date={date} color={COLOR} calendarSection="workout" />

      <SectionTitle>
        {`${t(date === today() ? 'workout_today_title' : 'workout_day_title')} · ${t('habits_count', doneCount, states.length)}`}
      </SectionTitle>
      {doneCount === states.length && (
        <Text style={styles.allDone} aria-live="polite">
          {t('workout_all_done')}
        </Text>
      )}
      <Card style={styles.plan}>
        {WORKOUT_ITEMS.map((item, index) => (
          <WorkoutRow
            key={item.prefix}
            item={item}
            date={date}
            state={states[index]}
            wantedVideo={wantedVideo}
            watched={watched}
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

      {date === today() && doneCount < states.length && (
        <Pressable
          role="button"
          onPress={() => {
            setPlayingId(undefined);
            router.push('/workout-session');
          }}
          style={({ pressed }) => [styles.start, pressed && { opacity: 0.8 }]}>
          <MaterialIcons name="play-arrow" size={26} color={readableOnWhite(COLOR)} />
          <Text style={[styles.startText, { color: readableOnWhite(COLOR) }]}>
            {t(doneCount === 0 ? 'session_start' : 'session_resume')}
          </Text>
        </Pressable>
      )}

      <VideoRow
        key={groupOf(currentGroup)}
        title={t('shorts_title')}
        videos={shortVideos.filter((v) => v.group === groupOf(currentGroup))}
        color={COLOR}
        wantedId={wantedVideo}
        onPlay={(video) => remember(video.id, video.title ?? '')}
        tabs={
          <View role="tablist" style={styles.filters}>
            {WORKOUT_ITEMS.map((item) => {
              const key = groupOf(item);
              const selected = item === currentGroup;
              return (
                <Pressable
                  key={key}
                  role="tab"
                  aria-selected={selected}
                  onPress={() => {
                    setGroup(key);
                    setSavedGroup(key);
                  }}
                  style={({ pressed }) => [styles.filter, selected && styles.filterSelected, pressed && { opacity: 0.7 }]}>
                  <Text style={[styles.filterText, selected && { color: '#FFFFFF' }]}>{t(item.tabKey)}</Text>
                </Pressable>
              );
            })}
          </View>
        }
      />

      <HealthTip hintKeys={WORKOUT_HINTS} section="workout" variant="light" color={COLOR} />
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', gap: 6 },
  filter: { flex: 1, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: `${COLOR}14` },
  filterSelected: { backgroundColor: readableOnWhite(COLOR) },
  filterText: { ...Type.label, color: readableOnWhite(COLOR) },
  plan: { marginBottom: 16 },
  start: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 52, borderRadius: 26, backgroundColor: '#FFFFFF', marginBottom: 16 },
  startText: { ...Type.bodyStrong },
  allDone: { ...Type.label, color: '#FFFFFF', marginHorizontal: 4, marginBottom: 10 },
  row: { paddingVertical: 10, paddingHorizontal: 6, marginHorizontal: -6, gap: 10 },
  rowDone: { backgroundColor: `${COLOR}14`, borderRadius: 12 },
  done: { flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: readableOnWhite(COLOR), borderRadius: 10, paddingHorizontal: 8 },
  doneText: { ...Type.micro, color: '#FFFFFF' },
  seen: { position: 'absolute', left: 4, bottom: 4, backgroundColor: 'rgba(0, 0, 0, 0.7)', borderRadius: 8, paddingHorizontal: 6 },
  divided: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#CAC4D0' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumb: { width: '28%', maxWidth: 160, aspectRatio: 16 / 9, borderRadius: 10, overflow: 'hidden', backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 2 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kind: { ...Type.bodyStrong, textTransform: 'uppercase' },
  title: { ...Type.label, color: '#1C1B1F' },
  minutes: { ...Type.caption, color: '#49454F' },
  choose: { minWidth: 52, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  close: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, minHeight: 44 },
  closeText: { ...Type.label },
  chooseCount: { ...Type.micro, color: '#49454F', fontVariant: ['tabular-nums'] },
  chooseLabel: { ...Type.caption },
});
