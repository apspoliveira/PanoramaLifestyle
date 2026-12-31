import { MaterialIcons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { OutlinedInput } from '@/components/forms/OutlinedInput';
import { useToast } from '@/components/feedback/Toast';
import { Card, Icon, PrimaryButton, ScreenScroll, SectionTitle } from '@/components/ui';
import { translate, useI18n, type Language } from '@/i18n';
import {
  notificationsSupported,
  requestNotificationPermission,
  syncReminders,
} from '@/services/notifications';
import { useSkipIntro } from '@/hooks/useSkipIntro';
import { useProfile } from '@/services/profile';
import {
  getReminderTimes,
  saveReminderTimes,
  REMINDERS,
  type ReminderSettings,
  type ReminderTime,
  type ReminderTimesMap,
} from '@/services/reminders';
import { getBool, setBool } from '@/services/storage';
import { Colors, sectionById } from '@/theme';
import { parseDecimal, parseInteger } from '@/utils/numbers';
import { Fonts, Type } from '@/typography';
import { isOutOfRange } from '@/utils/validation';
import { readableOnWhite } from '@/utils/colors';

const COLOR = Colors.settings;
const LANGUAGES: { code: Language; labelKey: 'lang_pt' | 'lang_en' }[] = [
  { code: 'pt', labelKey: 'lang_pt' },
  { code: 'en', labelKey: 'lang_en' },
];

const noneEnabled = (): ReminderSettings => Object.fromEntries(REMINDERS.map((r) => [r.prefKey, false]));
const defaultTimes = (): ReminderTimesMap => Object.fromEntries(REMINDERS.map((r) => [r.prefKey, r.times]));

export default function SettingsScreen() {
  const { t, language, setLanguage } = useI18n();
  const [skipIntro, setSkipIntro] = useSkipIntro();
  const { profile, loaded, saveProfile } = useProfile();
  const toast = useToast();

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState<Language>(language);
  const [reminders, setReminders] = useState<ReminderSettings>(noneEnabled);
  const [times, setTimes] = useState<ReminderTimesMap>(defaultTimes);
  const permissionGranted = useRef(false);
  const [ready, setReady] = useState({ profile: false, reminders: false });
  const [baseline, setBaseline] = useState<string | null>(null);

  // Fill the form once the stored profile/language are available (the screen can open before they load).
  // Adjusted while rendering rather than in an effect, so the empty form is never painted first.
  if (loaded && !ready.profile) {
    setName(profile.name);
    setAge(profile.age ? String(profile.age) : '');
    setWeight(profile.weight ? String(profile.weight) : '');
    setHeight(profile.height ? String(profile.height) : '');
    setReady((current) => ({ ...current, profile: true }));
  }

  const [seenLanguage, setSeenLanguage] = useState(language);
  if (seenLanguage !== language) {
    setSeenLanguage(language);
    setSelectedLanguage(language);
  }

  useEffect(() => {
    Promise.all(REMINDERS.map((r) => getBool(r.prefKey))).then((values) =>
      setReminders(Object.fromEntries(REMINDERS.map((r, i) => [r.prefKey, values[i]]))),
    );
    getReminderTimes().then((loadedTimes) => {
      setTimes(loadedTimes);
      setReady((current) => ({ ...current, reminders: true }));
    });
  }, []);

  const toggleReminder = async (prefKey: string, checked: boolean) => {
    if (!checked) {
      setReminders((current) => ({ ...current, [prefKey]: false }));
      return;
    }
    setReminders((current) => ({ ...current, [prefKey]: true }));
    // Browsers cannot schedule reminders: the choice and times are still saved, and take effect on the phone.
    if (!notificationsSupported) return;
    if (permissionGranted.current) return;
    if (await requestNotificationPermission()) {
      permissionGranted.current = true;
      toast(t('notif_enabled'));
    } else {
      toast(t('notif_denied'));
      setReminders(noneEnabled());
    }
  };

  const save = async () => {
    if (hasErrors) return;
    // Like Fragment_Settings, only non-empty (and valid) profile fields are saved.
    const changes: Parameters<typeof saveProfile>[0] = {};
    if (name.trim()) changes.name = name.trim();
    const parsedAge = parseInteger(age.trim());
    if (!Number.isNaN(parsedAge)) changes.age = parsedAge;
    const parsedWeight = parseDecimal(weight.trim());
    if (!Number.isNaN(parsedWeight)) changes.weight = parsedWeight;
    const parsedHeight = parseDecimal(height.trim());
    if (!Number.isNaN(parsedHeight)) changes.height = parsedHeight;

    await Promise.all([
      saveProfile(changes),
      setLanguage(selectedLanguage),
      ...REMINDERS.map((r) => setBool(r.prefKey, reminders[r.prefKey])),
      saveReminderTimes(times),
    ]);
    const tNew = (key: Parameters<typeof t>[0], ...args: (string | number)[]) =>
      translate(selectedLanguage, key, ...args);
    await syncReminders(reminders, times, tNew).catch(() => {});
    setBaseline(snapshot);
    toast(tNew('settings_saved'));
  };

  const [width, setWidth] = useState(0);
  const twoColumns = width >= 640;
  const ageError = isOutOfRange('age', age) ? t('settings_error_age') : undefined;
  const weightError = isOutOfRange('weight', weight) ? t('settings_error_weight') : undefined;
  const heightError = isOutOfRange('height', height) ? t('settings_error_height') : undefined;
  const hasErrors = Boolean(ageError || weightError || heightError);
  const snapshot = JSON.stringify({ name, age, weight, height, selectedLanguage, reminders, times });
  const dirty = baseline !== null && snapshot !== baseline;
  // Remember the loaded state once, so unsaved changes can be told from the untouched form.
  if (ready.profile && ready.reminders && baseline === null) setBaseline(snapshot);
  const activeCount = REMINDERS.filter((r) => reminders[r.prefKey]).length;
  const facts = [
    age.trim() ? t('settings_years', Number(age) || 0) : '',
    weight.trim() ? `${weight.trim()} kg` : '',
    height.trim() ? `${height.trim()} cm` : '',
  ].filter(Boolean);

  return (
    <ScreenScroll background={COLOR} keyboardShouldPersistTaps="handled">
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <Text style={styles.intro}>{t('settings_intro')}</Text>

      <SectionTitle>{t('title_general_data')}</SectionTitle>
      <Card padding={0} style={styles.card}>
        <View style={styles.profile}>
          <View style={[styles.avatar, { backgroundColor: `${COLOR}26` }]}>
            {name.trim() ? (
              <Text style={styles.avatarText}>{name.trim().charAt(0).toUpperCase()}</Text>
            ) : (
              <MaterialIcons name="person" size={32} color={COLOR} />
            )}
          </View>
          <View style={styles.profileText}>
            <Text style={styles.profileName} numberOfLines={1}>{name.trim() || t('settings_no_name')}</Text>
            {facts.length > 0 && <Text style={styles.profileFacts}>{facts.join(' · ')}</Text>}
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.form}>
        <OutlinedInput label={t('setup_hint_name')} color={COLOR} icon="person" value={name} onChangeText={setName} />
        <View style={styles.row}>
          <OutlinedInput
            label={t('setup_hint_age')}
            color={COLOR}
            value={age}
            onChangeText={setAge}
            keyboardType="number-pad"
            error={ageError}
            style={styles.rowField}
          />
          <OutlinedInput
            label={t('setup_hint_weight')}
            color={COLOR}
            value={weight}
            onChangeText={setWeight}
            keyboardType="decimal-pad"
            error={weightError}
            style={styles.rowField}
          />
          <OutlinedInput
            label={t('setup_hint_height')}
            color={COLOR}
            value={height}
            onChangeText={setHeight}
            keyboardType="decimal-pad"
            error={heightError}
            style={styles.rowField}
          />
        </View>
        </View>
      </Card>

      <SectionTitle>{t('settings_lang')}</SectionTitle>
      <Card style={styles.card}>
        <View role="radiogroup" style={styles.languages}>
          {LANGUAGES.map(({ code, labelKey }) => {
            const selected = selectedLanguage === code;
            return (
              <Pressable
                key={code}
                role="radio"
                aria-checked={selected}
                onPress={() => setSelectedLanguage(code)}
                style={[styles.chip, selected && styles.chipSelected]}>
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{t(labelKey)}</Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <SectionTitle>{t('settings_videos')}</SectionTitle>
      <Card style={styles.card}>
        <View style={styles.skipRow}>
          <View style={styles.skipText}>
            <Text style={styles.reminderLabel}>{t('settings_skip_intro')}</Text>
            <Text style={styles.skipHint}>{t('settings_skip_intro_hint')}</Text>
          </View>
          <Switch
            value={skipIntro}
            onValueChange={setSkipIntro}
            trackColor={{ true: COLOR, false: '#CAC4D0' }}
            thumbColor={Colors.white}
            aria-label={t('settings_skip_intro')}
          />
        </View>
      </Card>

      <SectionTitle>{`${t('settings_notifications')} · ${t('settings_reminders_active', activeCount, REMINDERS.length)}`}</SectionTitle>
      {!notificationsSupported && <Text style={styles.note}>{t('notif_unsupported')}</Text>}
      <View style={styles.columns}>
        {(twoColumns
          ? [REMINDERS.filter((_, i) => i % 2 === 0), REMINDERS.filter((_, i) => i % 2 === 1)]
          : [REMINDERS]
        ).map((column, columnIndex) => (
          <Card key={columnIndex} padding={0} style={[styles.card, styles.column]}>
            {column.map((r, index) => {
              const { color, icon } = sectionById(r.section);
              const enabled = reminders[r.prefKey];
              return (
                <View key={r.prefKey}>
                  {index > 0 && <View style={styles.divider} />}
                  <View style={styles.reminder}>
                    <View style={styles.reminderHeader}>
                      <View style={[styles.tile, { backgroundColor: `${color}26` }]}>
                        <Icon icon={icon} size={24} color={color} />
                      </View>
                      <Text style={styles.reminderLabel}>{t(r.labelKey)}</Text>
                      <Switch
                        value={enabled}
                        onValueChange={(checked) => toggleReminder(r.prefKey, checked)}
                        trackColor={{ true: COLOR, false: '#CAC4D0' }}
                        thumbColor={Colors.white}
                        aria-label={t(r.labelKey)}
                      />
                    </View>
                    {enabled && (
                      <TimeEditor
                        times={times[r.prefKey] ?? r.times}
                        color={COLOR}
                        onChange={(next) => setTimes((current) => ({ ...current, [r.prefKey]: next }))}
                      />
                    )}
                  </View>
                </View>
              );
            })}
          </Card>
        ))}
      </View>

      <PrimaryButton label={t('button_text_save')} onPress={save} color={Colors.white} textColor={COLOR} disabled={!dirty || hasErrors} />
      {!dirty && <Text style={styles.savedNote}>{t('settings_no_changes')}</Text>}
      </View>
    </ScreenScroll>
  );
}

/** Editable list of times for one reminder: "HH : MM ✕" rows plus an "add" button. */
function TimeEditor({
  times,
  color,
  onChange,
}: {
  times: ReminderTime[];
  color: string;
  onChange: (times: ReminderTime[]) => void;
}) {
  const { t } = useI18n();

  const update = (index: number, patch: Partial<ReminderTime>) =>
    onChange(times.map((time, i) => (i === index ? { ...time, ...patch } : time)));

  const remove = (index: number) => onChange(times.filter((_, i) => i !== index));

  const add = () => onChange([...times, { hour: 9, minute: 0 }]);

  return (
    <View style={styles.timeList}>
      {times.map((time, index) => (
        <View key={index} style={styles.timeRow}>
          <TimeField label={t('a11y_hour')} value={time.hour} max={23} onChange={(hour) => update(index, { hour })} />
          <Text style={styles.timeColon}>:</Text>
          <TimeField label={t('a11y_minute')} value={time.minute} max={59} onChange={(minute) => update(index, { minute })} />
          <Pressable
            role="button"
            aria-label={t('settings_notif_remove_time')}
            onPress={() => remove(index)}
            hitSlop={8}
            style={styles.timeRemove}>
            <MaterialIcons name="close" size={16} color={Colors.textLow} />
          </Pressable>
        </View>
      ))}
      <Pressable role="button" onPress={add} style={styles.timeAdd}>
        <MaterialIcons name="add" size={16} color={color} />
        <Text style={[styles.timeAddText, { color: readableOnWhite(color) }]}>{t('settings_notif_add_time')}</Text>
      </Pressable>
    </View>
  );
}

/** Compact two-digit HH or MM field; typed digits are clamped to `max` as they're entered. */
function TimeField({ value, max, label, onChange }: { value: number; max: number; label: string; onChange: (value: number) => void }) {
  const handleChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, 2);
    onChange(digits === '' ? 0 : Math.min(max, Number(digits)));
  };

  return (
    <TextInput
      value={String(value).padStart(2, '0')}
      onChangeText={handleChange}
      keyboardType="number-pad"
      aria-label={label}
      maxLength={2}
      style={styles.timeField}
    />
  );
}

const styles = StyleSheet.create({
  intro: { fontFamily: Fonts.heading, fontSize: 20, lineHeight: 28, color: '#FFFFFF', marginHorizontal: 4, marginBottom: 24 },
  form: { padding: 16 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: Fonts.heading, fontSize: 26, color: COLOR },
  profileText: { flex: 1 },
  profileName: { ...Type.title, color: '#1C1B1F' },
  profileFacts: { ...Type.caption, color: '#49454F', marginTop: 2 },
  note: { ...Type.caption, color: '#FFFFFF', marginBottom: 12, marginHorizontal: 4 },
  savedNote: { ...Type.caption, color: '#FFFFFF', marginTop: 12, textAlign: 'center' },
  divider: { height: 1, backgroundColor: 'rgba(0, 0, 0, 0.06)' },
  tile: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  reminder: { padding: 12 },
  reminderHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 48 },
  card: { marginBottom: 24 },
  columns: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  column: { flex: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  rowField: { flexGrow: 1, flexBasis: 90 },
  languages: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { borderWidth: 1.5, borderColor: '#79747E', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10, minHeight: 44, justifyContent: 'center' },
  chipSelected: { backgroundColor: COLOR, borderColor: COLOR },
  chipText: { ...Type.bodyStrong, color: '#1C1B1F' },
  chipTextSelected: { color: Colors.white },
  skipRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  skipText: { flex: 1 },
  skipHint: { ...Type.caption, color: '#49454F', marginTop: 2 },
  reminderLabel: { ...Type.bodyStrong, color: '#1C1B1F', flex: 1 },
  timeList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginStart: 58, marginTop: 4 },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F1F3',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  timeField: { ...Type.label, fontVariant: ['tabular-nums'], width: 22, color: '#1C1B1F', textAlign: 'center', padding: 0 },
  timeColon: { ...Type.label, color: '#1C1B1F' },
  timeRemove: { marginStart: 6, padding: 8, margin: -8 },
  timeAdd: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: 8 },
  timeAddText: { ...Type.label },
});
