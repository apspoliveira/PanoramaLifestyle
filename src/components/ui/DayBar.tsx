import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useI18n } from '@/i18n';
import { Colors, type SectionId } from '@/theme';
import { formatDate, parseDate, today } from '@/utils/dates';
import { Fonts, Type } from '@/typography';
import { useScreenBackground } from './ScreenScroll';
import { onColor, readableOnWhite } from '@/utils/colors';

type IconName = 'chevron-left' | 'chevron-right' | 'calendar-month';

/**
 * Day selector shared by every daily screen: previous/next day, a "today" shortcut and,
 * when `calendarSection` is given, the calendar.
 */
export function DayBar({
  date,
  color,
  calendarSection,
}: {
  date: string;
  color: string;
  calendarSection?: SectionId;
}) {
  const { t, language } = useI18n();
  const background = useScreenBackground() ?? color;
  const isToday = date === today();
  const formatted = parseDate(date).toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long' });
  const label = formatted.charAt(0).toUpperCase() + formatted.slice(1);
  // On small phones the buttons leave little room: weekday and date get a line each, in smaller type.
  const narrow = useWindowDimensions().width < 360;

  const goToDay = (offset: number) => {
    const base = parseDate(date);
    router.setParams({ date: formatDate(new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset)) });
  };

  return (
    <View style={[styles.dayBar, narrow && styles.dayBarNarrow]}>
      <RoundButton icon="chevron-left" color={color} label={t('nutrition_prev_day')} onPress={() => goToDay(-1)} />
      <View style={styles.dayText}>
        <Text style={[styles.dayLabel, narrow && styles.dayLabelNarrow, { color: onColor(background) }]} numberOfLines={2}>
          {narrow ? label.replace(', ', ',\n') : label}
        </Text>
        {!isToday && (
          <Pressable role="button" onPress={() => router.setParams({ date: today() })} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={styles.todayChip}>
            <Text style={[styles.todayText, { color: onColor(background) }]}>{t('nutrition_today')}</Text>
          </Pressable>
        )}
      </View>
      <RoundButton icon="chevron-right" color={color} label={t('nutrition_next_day')} onPress={() => goToDay(1)} />
      {calendarSection && (
        <RoundButton
          icon="calendar-month"
          color={color}
          label={t('calendar')}
          onPress={() => router.push({ pathname: '/calendar', params: { date, section: calendarSection } })}
        />
      )}
    </View>
  );
}

function RoundButton({ icon, color, label, onPress }: { icon: IconName; color: string; label: string; onPress: () => void }) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      onPress={onPress}
      style={({ pressed }) => [styles.round, pressed && { opacity: 0.8 }]}>
      <MaterialIcons name={icon} size={24} color={readableOnWhite(color, 3)} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dayBar: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 20 },
  dayBarNarrow: { gap: 4 },
  dayText: { flex: 1, alignItems: 'center', gap: 4 },
  dayLabel: { fontFamily: Fonts.heading, fontSize: 20, lineHeight: 26, color: '#FFFFFF', textAlign: 'center' },
  dayLabelNarrow: { fontSize: 16, lineHeight: 22 },
  todayChip: { backgroundColor: 'rgba(255, 255, 255, 0.25)', borderRadius: 14, paddingHorizontal: 12, minHeight: 36, justifyContent: 'center' },
  todayText: { ...Type.label, color: '#FFFFFF' },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.white, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.15)' },
});
