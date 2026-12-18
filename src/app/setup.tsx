import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OutlinedInput } from '@/components/forms/OutlinedInput';
import { useToast } from '@/components/feedback/Toast';
import { Card, PrimaryButton } from '@/components/ui';
import { useI18n, type Language } from '@/i18n';
import { useProfile } from '@/services/profile';
import { Colors } from '@/theme';
import { parseDecimal, parseInteger } from '@/utils/numbers';
import { Type } from '@/typography';
import { isOutOfRange, type ProfileField } from '@/utils/validation';

const PRIMARY = Colors.nutrition;

const LANGUAGES: { code: Language; labelKey: 'lang_pt' | 'lang_en' }[] = [
  { code: 'pt', labelKey: 'lang_pt' },
  { code: 'en', labelKey: 'lang_en' },
];

export default function SetupScreen() {
  const { t, language, setLanguage } = useI18n();
  const { saveProfile } = useProfile();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  // Errors only appear for fields the user has left, or for all of them after pressing "Começar".
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  const errorFor = (field: 'name' | ProfileField, value: string): string | undefined => {
    if (!touched[field] && !submitted) return undefined;
    if (!value.trim()) return t('setup_required');
    if (field === 'name') return undefined;
    if (isOutOfRange(field, value)) {
      return t(field === 'age' ? 'settings_error_age' : field === 'weight' ? 'settings_error_weight' : 'settings_error_height');
    }
    return undefined;
  };
  const touch = (field: string) => () => setTouched((current) => ({ ...current, [field]: true }));

  const start = async () => {
    setSubmitted(true);
    const values = { name: name.trim(), age: age.trim(), weight: weight.trim(), height: height.trim() };
    const missing = Object.values(values).some((value) => value === '');
    const bad = isOutOfRange('age', values.age) || isOutOfRange('weight', values.weight) || isOutOfRange('height', values.height);
    if (missing || bad) return;
    await saveProfile({
      name: values.name,
      age: parseInteger(values.age),
      height: parseDecimal(values.height),
      weight: parseDecimal(values.weight),
      setupCompleted: true,
    });
    router.replace('/home');
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.flex}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24 }]}>
        <Text role="heading" aria-level={1} style={styles.title}>{t('setup_welcome')}</Text>
        <Text style={styles.subtitle}>{t('setup_subtitle')}</Text>

        <View role="radiogroup" aria-label={t('setup_language')} style={styles.languages}>
          {LANGUAGES.map(({ code, labelKey }) => {
            const selected = language === code;
            return (
              <Pressable
                key={code}
                role="radio"
                aria-checked={selected}
                onPress={() => setLanguage(code)}
                style={[styles.chip, selected && styles.chipSelected]}>
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{t(labelKey)}</Text>
              </Pressable>
            );
          })}
        </View>

        <Card padding={20} style={styles.card}>
          <OutlinedInput
            label={t('setup_hint_name')}
            color={PRIMARY}
            icon="person"
            value={name}
            onChangeText={setName}
            onBlur={touch('name')}
            error={errorFor('name', name)}
            autoCapitalize="words"
            autoComplete="name"
            returnKeyType="next"
          />
          <View style={styles.row}>
            <OutlinedInput
              label={t('setup_hint_age')}
              color={PRIMARY}
              value={age}
              onChangeText={setAge}
              onBlur={touch('age')}
              error={errorFor('age', age)}
              keyboardType="number-pad"
              style={styles.rowField}
            />
            <OutlinedInput
              label={t('setup_hint_weight')}
              color={PRIMARY}
              value={weight}
              onChangeText={setWeight}
              onBlur={touch('weight')}
              error={errorFor('weight', weight)}
              keyboardType="decimal-pad"
              style={styles.rowField}
            />
            <OutlinedInput
              label={t('setup_hint_height')}
              color={PRIMARY}
              value={height}
              onChangeText={setHeight}
              onBlur={touch('height')}
              error={errorFor('height', height)}
              keyboardType="decimal-pad"
              style={styles.rowField}
              onSubmitEditing={start}
            />
          </View>
          <Text style={styles.privacy}>{t('setup_privacy')}</Text>
        </Card>

        <PrimaryButton
          label={t('setup_button_start')}
          onPress={start}
          color={PRIMARY}
          height={64}
          radius={16}
          style={styles.button}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.white },
  content: { paddingHorizontal: 24, width: '100%', maxWidth: 560, alignSelf: 'center' },
  title: { ...Type.heading, color: PRIMARY, textAlign: 'center' },
  subtitle: { ...Type.body, color: '#49454F', textAlign: 'center', marginTop: 8 },
  card: { marginTop: 24 },
  languages: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 20 },
  chip: { borderWidth: 1.5, borderColor: '#79747E', borderRadius: 12, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center' },
  chipSelected: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  chipText: { ...Type.bodyStrong, color: '#1C1B1F' },
  chipTextSelected: { color: Colors.white },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  rowField: { flexGrow: 1, flexBasis: 90 },
  privacy: { ...Type.caption, color: '#49454F', marginTop: 16 },
  button: { marginTop: 32 },
});
