import { Image } from 'expo-image';
import { AccessibilityInfo } from 'react-native';
import { useEffect, useState } from 'react';

const POSE = { idle: require('../assets/kamo-idle.webp'), think: require('../assets/kamo-think.webp'), sleep: require('../assets/kamo-sleep.webp'), still: require('../assets/kamo.png') };
/** Kamo, drawn from the same 3D model as the website: breathing, looking around, thinking or asleep. */
export function Kamo({ pose = 'idle', width = 280 }: { pose?: 'idle' | 'think' | 'sleep'; width?: number }) {
  const [calm, setCalm] = useState(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setCalm).catch(() => {}); }, []);
  return <Image source={calm ? POSE.still : POSE[pose]} autoplay placeholder={pose === "sleep" ? undefined : POSE.still} placeholderContentFit="contain" contentFit="contain" style={{ width, height: width * 0.699 }} accessibilityLabel={pose === 'sleep' ? 'Kamo the chameleon, asleep' : 'Kamo the chameleon'} />;
}
