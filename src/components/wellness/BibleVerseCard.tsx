import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { useI18n, type Translate } from '@/i18n';
import { Card } from '@/components/ui';
import { Fonts, Type } from '@/typography';

// abibliadigital.com.br (formerly used here) is down (HTTP 503, dead Heroku app).
// bible-api.com's Almeida translation is the Portuguese source it still serves reliably.
const VERSE_URL = 'https://bible-api.com/?random=verse&translation=almeida';

type VerseState =
  | { status: 'loading' }
  | { status: 'loaded'; text: string; reference: string }
  | { status: 'failed' };

/** "Daily inspiration" card from Fragment_Trust: random verse with a fallback. */
export function BibleVerseCard({ color }: { color: string }) {
  const { t } = useI18n();
  const [verse, setVerse] = useState<VerseState>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    fetch(VERSE_URL, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        if (typeof json?.text !== 'string' || typeof json?.reference !== 'string') {
          throw new Error('Unexpected response');
        }
        setVerse({ status: 'loaded', text: json.text.trim(), reference: json.reference });
      })
      .catch(() => setVerse({ status: 'failed' }))
      .finally(() => clearTimeout(timeout));

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  const { text, reference } = getVerseDisplay(verse, t);

  return (
    <Card padding={24} style={styles.card}>
      <Text style={[styles.title, { color: color }]}>{t('settings_bible_title')}</Text>
      <Text style={styles.verse}>{text}</Text>
      {reference !== '' && <Text style={[styles.reference, { color }]}>{reference}</Text>}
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
  title: { ...Type.label, textTransform: 'uppercase', letterSpacing: 0.5, opacity: 0.7,
    
    marginBottom: 12 },
  verse: { ...Type.lead, fontFamily: Fonts.serifItalic, lineHeight: 28, color: '#000000',
    fontStyle: 'italic',
    textAlign: 'center' },
  reference: { ...Type.caption, textAlign: 'center',
    marginTop: 16 },
});
