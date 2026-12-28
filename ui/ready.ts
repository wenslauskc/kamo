import { Alert, Platform } from 'react-native';
import { hasKey } from '@/core/claude';
import { toast } from '@/core/data';
import { disk } from '@/core/storage';

const agreed = () => disk.get('kamo-agreed') === '1';
/** Once, before the first question: who answers, what is sent, and who Kamo is for. */
export function ready(): Promise<boolean> {
  if (!hasKey()) { toast('Answers aren’t switched on in this copy of Kamo yet.'); return Promise.resolve(false); }
  if (agreed()) return Promise.resolve(true);
  const yes = () => { disk.set('kamo-agreed', '1'); return true; };
  if (Platform.OS === 'web') return Promise.resolve(yes());
  return new Promise((done) => Alert.alert('Kamo’s answers come from AI', 'What you ask, any photo or file you add, and your timetable are sent to Claude, an AI made by Anthropic, to be answered. It can make mistakes, so check anything important.\n\nKamo is for students aged 18 and over.', [
    { text: 'Not now', style: 'cancel', onPress: () => done(false) },
    { text: 'I’m 18 or over, agree', onPress: () => done(yes()) },
  ], { cancelable: true, onDismiss: () => done(false) }));
}
