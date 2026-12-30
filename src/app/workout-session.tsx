import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { loadWeek, streakOf } from '@/components/home/WeekSummary';
import { YouTubeEmbed } from '@/components/media/YouTubeEmbed';
import { WORKOUT_ITEMS } from '@/data/workoutItems';
import { pickPrefix, planFor } from '@/data/workoutPlan';
import { useHabitStates } from '@/hooks/useHabits';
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

const leave = () => (router.canGoBack() ? router.back() : router.replace('/workout'));

/** The screen must not switch off while the user is following a video. Not every browser allows it. */
function useScreenAwake() {
  useEffect(() => {
    const active = activateKeepAwakeAsync(KEEP_AWAKE_TAG).then(
      () => true,
      () => false,
    );
    return () => {
      active.then((on) => (on ? deactivateKeepAwake(KEEP_AWAKE_TAG) : undefined)).catch(() => {});
    };
  }, []);
}

/** Today's videos and where to start, read before the first player opens so it never swaps videos. */
async function loadSession(date: string) {
  const read = (prefix: string) => AsyncStorage.getItem(dailyKey(prefix, date)).catch(() => null);
  const picks = await Promise.all(WORKOUT_ITEMS.map((item) => read(pickPrefix(item))));
  const done = await Promise.all(WORKOUT_ITEMS.map((item) => read(item.prefix)));
  const videos = WORKOUT_ITEMS.map((item, index) => planFor(item, date, picks[index] ?? '').video);
  return { videos, start: Math.max(done.indexOf(null), 0) };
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
  useScreenAwake();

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
  const next = useCallback(() => setStep(following), [following]);

  if (step === undefined) return <View style={styles.root} />;

  const doneCount = states.filter(([done]) => done).length;
  // The player keeps 16:9 and leaves room for the title and button on wide or short windows.
  const playerWidth = Math.min(width - 32, 760, Math.max(height * 0.5, 180) * (16 / 9));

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
              autoplay
              start={skipIntro ? video.start : undefined}
              onEnded={next}
              onWatched={() => {
                watched.mark(video.id);
                const [done, setDone] = states[step];
                if (done) return;
                successFeedback();
                setDone(true);
              }}
            />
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
