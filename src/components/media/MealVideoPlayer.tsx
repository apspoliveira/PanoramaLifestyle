import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

/** Players currently on screen; starting one pauses the others so videos never overlap. */
const mounted = new Set<VideoPlayer>();

/** Plays a bundled meal video (16:9) with the native controls, starting as soon as it is ready. */
export function MealVideoPlayer({ source }: { source: number }) {
  const player = useVideoPlayer(source, (instance) => {
    instance.loop = false;
  });

  useEffect(() => {
    // Calling play() while the file is still loading is ignored on some platforms (web in particular),
    // so start when the player reports it is ready, and also right away in case it already is.
    const subscription = player.addListener('statusChange', ({ status }) => {
      if (status === 'readyToPlay') player.play();
    });
    for (const other of mounted) other.pause();
    mounted.add(player);
    player.play();
    return () => {
      subscription.remove();
      mounted.delete(player);
    };
  }, [player]);

  return (
    <View style={styles.frame}>
      <VideoView player={player} style={styles.video} nativeControls contentFit="contain" fullscreenOptions={{ enable: true }} />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000000', overflow: 'hidden' },
  video: { width: '100%', height: '100%' },
});
