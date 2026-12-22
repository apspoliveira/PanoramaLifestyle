import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { useI18n, type Translate } from '@/i18n';
import { Card } from '@/components/ui';
import { Fonts, Type } from '@/typography';
import { readableOnWhite } from '@/utils/colors';

// bible-api.com dropped its "almeida" translation and the "?random=verse" query (both now 404).
// It still serves Almeida Revista e Corrigida (arc1911) and the Berean Standard Bible (bsb) by
// reference, so each visit picks one of these encouraging passages at random.
const VERSE_API = 'https://bible-api.com';
const PASSAGES: { pt: string; en: string }[] = [
  { pt: 'Salmos 23:1', en: 'Psalms 23:1' },
  { pt: 'Salmos 46:1', en: 'Psalms 46:1' },
  { pt: 'Salmos 121:1-2', en: 'Psalms 121:1-2' },
  { pt: 'Salmos 34:8', en: 'Psalms 34:8' },
  { pt: 'Salmos 37:5', en: 'Psalms 37:5' },
  { pt: 'Provérbios 3:5-6', en: 'Proverbs 3:5-6' },
  { pt: 'Isaías 41:10', en: 'Isaiah 41:10' },
  { pt: 'Isaías 40:31', en: 'Isaiah 40:31' },
  { pt: 'Jeremias 29:11', en: 'Jeremiah 29:11' },
  { pt: 'Mateus 11:28', en: 'Matthew 11:28' },
  { pt: 'Mateus 6:34', en: 'Matthew 6:34' },
  { pt: 'João 14:27', en: 'John 14:27' },
  { pt: 'João 3:16', en: 'John 3:16' },
  { pt: 'Romanos 8:28', en: 'Romans 8:28' },
  { pt: 'Romanos 12:2', en: 'Romans 12:2' },
  { pt: 'Filipenses 4:6-7', en: 'Philippians 4:6-7' },
  { pt: 'Filipenses 4:13', en: 'Philippians 4:13' },
  { pt: '1 Coríntios 6:19-20', en: '1 Corinthians 6:19-20' },
  { pt: '3 João 1:2', en: '3 John 1:2' },
  { pt: '1 Pedro 5:7', en: '1 Peter 5:7' },
  { pt: 'Hebreus 11:1', en: 'Hebrews 11:1' },
  { pt: 'Josué 1:9', en: 'Joshua 1:9' },
];

type VerseState =
  | { status: 'loading' }
  | { status: 'loaded'; text: string; reference: string }
  | { status: 'failed' };

/** "Daily inspiration" card from Fragment_Trust: random verse with a fallback. */
export function BibleVerseCard({ color }: { color: string }) {
  const { t, language } = useI18n();
  const [verse, setVerse] = useState<VerseState>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const passage = PASSAGES[Math.floor(Math.random() * PASSAGES.length)];
    const url =
      language === 'en'
        ? `${VERSE_API}/${encodeURIComponent(passage.en)}?translation=bsb`
        : `${VERSE_API}/${encodeURIComponent(passage.pt)}?translation=arc1911`;

    fetch(url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        if (typeof json?.text !== 'string' || typeof json?.reference !== 'string') {
          throw new Error('Unexpected response');
        }
        setVerse({ status: 'loaded', text: json.text.replace(/\s+/g, ' ').trim(), reference: json.reference });
      })
      .catch(() => setVerse({ status: 'failed' }))
      .finally(() => clearTimeout(timeout));

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [language]);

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
