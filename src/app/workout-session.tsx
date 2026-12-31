import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { loadWeek, streakOf } from '@/components/home/WeekSummary';
import { CAN_CHANGE_SPEED, YouTubeEmbed, type YouTubeControls } from '@/components/media/YouTubeEmbed';
import { WORKOUT_ITEMS } from '@/data/workoutItems';
import { pickPrefix, planFor } from '@/data/workoutPlan';
import { useHabitStates } from '@/hooks/useHabits';
import { useScreenAwake } from '@/hooks/useScreenAwake';
import { useSkipIntro } from '@/hooks/useSkipIntro';
import { useWatched } from '@/hooks/useWatched';
import { useI18n } from '@/i18n';
import { recordRecent, videoHref } from '@/services/recents';
import { dailyKey } from '@/services/storage';
import { Colors, sectionById } from '@/theme';
import { Type } from '@/typography';
import { readableOnWhite } from '@/utils/colors';
import { today } from '@/utils/dates';
import { successFeedback } from '@/utils/haptics';
import { cleanVideoTitle } from '@/utils/titles';

const BACKGROUND = readableOnWhite(Colors.workout);
const KEEP_AWAKE_TAG = 'workout-session';
const SPEEDS = [1, 1.25, 0.75];

/** Where each video was left, to carry on from the same second. */
const positionKey = (videoId: string) => `video_pos_${videoId}`;

const clock = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};

const leave = () => (router.canGoBack() ? router.back() : router.replace('/workout'));

/** Today's videos and where to start, read before the first player opens so it never swaps videos. */
async function loadSession(date: string) {
  const read = (prefix: string) => AsyncStorage.getItem(dailyKey(prefix, date)).catch(() => null);
  const picks = await Promise.all(WORKOUT_ITEMS.map((item) => read(pickPrefix(item))));
  const done = await Promise.all(WORKOUT_ITEMS.map((item) => read(item.prefix)));
  const videos = WORKOUT_ITEMS.map((item, index) => planFor(item, date, picks[index] ?? '').video);
  const positions = await Promise.all(videos.map((video) => AsyncStorage.getItem(positionKey(video.id)).catch(() => null)));
  return { videos, positions: positions.map((position) => Number(position) || 0), start: Math.max(done.indexOf(null), 0) };
}

/** Guided workout: today's four videos one at a time, full screen and without the menu. */
export default function WorkoutSession() {
  const { t } = useI18n();
  const [date] = useState(today);
  const [session, setSession] = useState<Awaited<ReturnType<typeof loadSession>>>();
  const [step, setStep] = useState<number>();
  const [streak, setStreak] = useState(0);
  const states = useHabitStates(WORKOUT_ITEMS, date);
  const watched = useWatched();
  const [skipIntro] = useSkipIntro();
  const { width, height } = useWindowDimensions();
  useScreenAwake(KEEP_AWAKE_TAG);
  const player = useRef<YouTubeControls>(null);
  const saved = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState({ id: '', time: 0, duration: 0 });
  const [rate, setRate] = useState(1);

  useEffect(() => {
    loadSession(date).then((loaded) => {
      setSession(loaded);
      setStep(loaded.start);
    });
  }, [date]);

  const total = WORKOUT_ITEMS.length;
  const finished = step === total;
  const video = step === undefined ? undefined : session?.videos[step];

  useEffect(() => {
    if (!video) return;
    const title = video.title ?? '';
    recordRecent({ id: video.id, kind: 'workout', title, category: t(sectionById('workout').labelKey), href: videoHref('/workout', video.id), categoryHref: '/workout' });
  }, [video, t]);

  useEffect(() => {
    if (finished) loadWeek().then((days) => setStreak(streakOf(days)));
  }, [finished]);

  // Kinds already done today are skipped.
  const found = states.findIndex(([done], index) => index > (step ?? 0) && !done);
  const following = found === -1 ? total : found;
  const next = useCallback(() => {
    setPlaying(false);
    setStep(following);
  }, [following]);

  const videoId = video?.id;
  const onProgress = useCallback(
    (time: number, duration: number) => {
      if (!videoId) return;
      setProgress({ id: videoId, time, duration });
      if (Math.abs(time - saved.current) < 5) return;
      saved.current = time;
      // Near the beginning or the end there is nothing worth carrying on from.
      const keep = time > 10 && time < duration - 30;
      (keep ? AsyncStorage.setItem(positionKey(videoId), String(Math.floor(time))) : AsyncStorage.removeItem(positionKey(videoId))).catch(() => {});
    },
    [videoId],
  );

  const ended = useCallback(() => {
    if (videoId) AsyncStorage.removeItem(positionKey(videoId)).catch(() => {});
    next();
  }, [videoId, next]);

  if (step === undefined) return <View style={styles.root} />;

  const doneCount = states.filter(([done]) => done).length;
  // The player keeps 16:9 and leaves room for the controls and button on wide or short windows.
  const playerWidth = Math.min(width - 32, 760, Math.max(height - 460, 180) * (16 / 9));
  const { time, duration } = progress.id === videoId ? progress : { time: 0, duration: 0 };
  const startAt = session?.positions[step] ?? 0;
  const seek = (seconds: number) => player.current?.seekTo(Math.min(Math.max(seconds, 0), duration));

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.top}>
        <Pressable role="button" aria-label={t('session_leave')} onPress={leave} style={({ pressed }) => [styles.icon, pressed && { opacity: 0.6 }]}>
          <MaterialIcons name="close" size={28} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.stepText} aria-live="polite">
          {finished ? '' : t('session_step', step + 1, total)}
        </Text>
        <View style={styles.icon} />
      </View>
      <View style={styles.progress}>
        {WORKOUT_ITEMS.map((item, index) => (
          <View key={item.prefix} style={[styles.segment, (states[index][0] || index === step) && styles.segmentOn, index === step && !states[index][0] && styles.segmentCurrent]} />
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {!video ? (
          <View style={styles.end}>
            <MaterialIcons name={doneCount === total ? 'emoji-events' : 'flag'} size={72} color="#FFFFFF" />
            <Text style={styles.endTitle} aria-live="polite">
              {t(doneCount === total ? 'session_complete' : 'session_over')}
            </Text>
            <Text style={styles.endText}>{t('session_count', doneCount, total)}</Text>
            {streak > 1 && <Text style={styles.endText}>{t('week_streak', streak)}</Text>}
            <View style={styles.list}>
              {WORKOUT_ITEMS.map((item, index) => (
                <View key={item.prefix} style={styles.listRow}>
                  <MaterialIcons name={states[index][0] ? 'check-circle' : 'radio-button-unchecked'} size={24} color="#FFFFFF" />
                  <Text style={styles.listText}>{t(item.tabKey)}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <View style={[styles.current, { width: playerWidth }]}>
            <YouTubeEmbed
              key={video.id}
              videoId={video.id}
              height={Math.round((playerWidth * 9) / 16)}
              ref={player}
              autoplay
              controls={false}
              start={startAt || (skipIntro ? video.start : undefined)}
              onProgress={onProgress}
              onPlayingChange={(now) => {
                setPlaying(now);
                // Each video starts at normal speed.
                if (now) player.current?.setRate(rate);
              }}
              onEnded={ended}
              onWatched={() => {
                watched.mark(video.id);
                const [done, setDone] = states[step];
                if (done) return;
                successFeedback();
                setDone(true);
              }}
            />
            <View style={styles.track}>
              <View style={[styles.trackDone, { width: `${duration ? (time / duration) * 100 : 0}%` }]} />
            </View>
            <View style={styles.times}>
              <Text style={styles.time}>{clock(time)}</Text>
              {duration > 0 && <Text style={styles.time}>{t('session_left', clock(duration - time))}</Text>}
            </View>
            <View style={styles.controls}>
              <Pressable role="button" aria-label={t('session_back10')} onPress={() => seek(time - 10)} style={({ pressed }) => [styles.control, pressed && { opacity: 0.6 }]}>
                <MaterialIcons name="replay-10" size={34} color="#FFFFFF" />
              </Pressable>
              <Pressable
                role="button"
                aria-label={t(playing ? 'session_pause' : 'session_play')}
                onPress={() => (playing ? player.current?.pause() : player.current?.play())}
                style={({ pressed }) => [styles.playButton, pressed && { opacity: 0.8 }]}>
                <MaterialIcons name={playing ? 'pause' : 'play-arrow'} size={40} color={BACKGROUND} />
              </Pressable>
              <Pressable role="button" aria-label={t('session_forward10')} onPress={() => seek(time + 10)} style={({ pressed }) => [styles.control, pressed && { opacity: 0.6 }]}>
                <MaterialIcons name="forward-10" size={34} color="#FFFFFF" />
              </Pressable>
              {CAN_CHANGE_SPEED && (
                <Pressable
                  role="button"
                  aria-label={t('session_speed', `${String(rate).replace('.', ',')}×`)}
                  onPress={() => {
                    const faster = SPEEDS[(SPEEDS.indexOf(rate) + 1) % SPEEDS.length];
                    setRate(faster);
                    player.current?.setRate(faster);
                  }}
                  style={({ pressed }) => [styles.control, pressed && { opacity: 0.6 }]}>
                  <Text style={styles.speed}>{String(rate).replace('.', ',')}×</Text>
                </Pressable>
              )}
            </View>
            {startAt > 0 && (
              <Pressable role="button" onPress={() => seek(0)} style={({ pressed }) => [styles.restart, pressed && { opacity: 0.6 }]}>
                <Text style={styles.restartText}>{t('session_restart')}</Text>
              </Pressable>
            )}
            <View style={styles.kindLine}>
              <MaterialIcons name={WORKOUT_ITEMS[step].icon} size={22} color="#FFFFFF" />
              <Text style={styles.kind}>
                {t(WORKOUT_ITEMS[step].tabKey)}
                {video.minutes ? ` · ${video.minutes} min` : ''}
              </Text>
            </View>
            <Text style={styles.title}>{cleanVideoTitle(video.title ?? '')}</Text>
            <View style={styles.kindLine}>
              {states[step][0] && <MaterialIcons name="check-circle" size={18} color="#FFFFFF" />}
              <Text style={styles.hint} aria-live="polite">
                {t(states[step][0] ? 'workout_done' : 'session_hint')}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.bottom}>
        <Pressable role="button" onPress={finished ? leave : next} style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}>
          <Text style={styles.buttonText}>{t(finished ? 'session_back' : following === total ? 'session_finish' : 'session_next')}</Text>
        </Pressable>
        {!finished && following < total && <Text style={styles.hint}>{t('session_up_next', t(WORKOUT_ITEMS[following].tabKey))}</Text>}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BACKGROUND },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  stepText: { ...Type.bodyStrong, color: '#FFFFFF' },
  progress: { flexDirection: 'row', gap: 6, paddingHorizontal: 16 },
  segment: { flex: 1, height: 6, borderRadius: 3, backgroundColor: 'rgba(255, 255, 255, 0.3)' },
  segmentOn: { backgroundColor: '#FFFFFF' },
  segmentCurrent: { opacity: 0.6 },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  current: { gap: 10 },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255, 255, 255, 0.3)', overflow: 'hidden' },
  trackDone: { height: 6, backgroundColor: '#FFFFFF' },
  times: { flexDirection: 'row', justifyContent: 'space-between' },
  time: { ...Type.caption, color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20 },
  control: { minWidth: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  playButton: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  speed: { ...Type.bodyStrong, color: '#FFFFFF' },
  restart: { alignSelf: 'center', minHeight: 44, justifyContent: 'center' },
  restartText: { ...Type.label, color: '#FFFFFF', textDecorationLine: 'underline' },
  kindLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kind: { ...Type.bodyStrong, color: '#FFFFFF', textTransform: 'uppercase' },
  title: { ...Type.lead, color: '#FFFFFF' },
  hint: { ...Type.caption, color: '#FFFFFF' },
  end: { alignItems: 'center', gap: 8 },
  endTitle: { ...Type.lead, color: '#FFFFFF', textAlign: 'center' },
  endText: { ...Type.label, color: '#FFFFFF', textAlign: 'center' },
  list: { gap: 10, marginTop: 16 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  listText: { ...Type.bodyStrong, color: '#FFFFFF' },
  bottom: { alignItems: 'center', gap: 8, padding: 16 },
  button: { width: '100%', maxWidth: 760, minHeight: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  buttonText: { ...Type.bodyStrong, color: BACKGROUND },
});
