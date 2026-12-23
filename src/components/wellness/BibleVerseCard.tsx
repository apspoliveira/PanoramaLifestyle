import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Card } from '@/components/ui';
import { PASSAGES } from '@/data/bibleVerses';
import { useI18n, type Translate } from '@/i18n';
import { Fonts, Type } from '@/typography';
import { readableOnWhite } from '@/utils/colors';

// Portuguese passages ship with the app (see data/bibleVerses); English ones come from bible-api.com.
const VERSE_API = 'https://bible-api.com';

type VerseState =
  | { status: 'loading' }
  | { status: 'loaded'; text: string; reference: string }
  | { status: 'failed' };

/** "Daily inspiration" card from Fragment_Trust: random verse with a fallback. */
export function BibleVerseCard({ color }: { color: string }) {
  const { t, language } = useI18n();
  // One passage per visit; switching language keeps the same one.
  const [passage] = useState(() => PASSAGES[Math.floor(Math.random() * PASSAGES.length)]);
  const [english, setEnglish] = useState<VerseState>({ status: 'loading' });
  const verse: VerseState = language === 'en' ? english : { status: 'loaded', text: passage.text, reference: passage.reference };

  useEffect(() => {
    if (language !== 'en') return;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const url = `${VERSE_API}/${encodeURIComponent(passage.en)}?translation=bsb`;

    fetch(url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        if (typeof json?.text !== 'string' || typeof json?.reference !== 'string') {
          throw new Error('Unexpected response');
        }
        setEnglish({ status: 'loaded', text: json.text.replace(/\s+/g, ' ').trim(), reference: json.reference });
      })
      .catch(() => setEnglish({ status: 'failed' }))
      .finally(() => clearTimeout(timeout));

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [language, passage]);

  const { text, reference } = getVerseDisplay(verse, t);

  return (
    <Card padding={24} style={styles.card}>
      <Text style={[styles.title, { color: readableOnWhite(color) }]}>{t('settings_bible_title')}</Text>
      <Text style={styles.verse}>{text}</Text>
      {reference !== '' && <Text style={[styles.reference, { color: readableOnWhite(color) }]}>{reference}</Text>}
    </Card>
  );
}

function getVerseDisplay(verse: VerseState, translate: Translate) {
  if (verse.status === 'loaded') {
    return {
      text: translate('bible_verse_format', verse.text),
      reference: translate('bible_reference_format', verse.reference),
    };
  }

  if (verse.status === 'failed') {
    return {
      text: translate('default_bible_verse'),
      reference: translate('default_bible_reference'),
    };
  }

  return {
    text: translate('settings_bible_loading'),
    reference: '',
  };
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 24,
  },
  title: { ...Type.label, textTransform: 'uppercase', letterSpacing: 0.5,
    
    marginBottom: 12 },
  verse: { ...Type.lead, fontFamily: Fonts.serifItalic, lineHeight: 28, color: '#000000',
    fontStyle: 'italic',
    textAlign: 'center' },
  reference: { ...Type.caption, textAlign: 'center',
    marginTop: 16 },
});
