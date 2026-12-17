import type { ReactNode } from 'react';

import { Card } from '@/components/ui';
import { LazyYouTube } from '@/components/media/LazyYouTube';
import { Colors } from '@/theme';

interface VideoCardProps {
  header: ReactNode;
  videoId: string;
  videoTitle?: string;
  background?: string;
}

/** Card with a header (title or checkbox) above a 200dp YouTube player. */
export function VideoCard({
  header,
  videoId,
  videoTitle,
  background = Colors.white,
}: VideoCardProps) {
  return (
    <Card color={background} style={{ marginBottom: 16 }}>
      {header}
      <LazyYouTube videoId={videoId} title={videoTitle} />
    </Card>
  );
}
