import * as Clipboard from 'expo-clipboard';
import * as WebBrowser from 'expo-web-browser';
import { toast } from '@/core/data';
import { openSheet } from './nav';

/** The website, where the student's own Claude account answers. Set when building; left out, Kamo offers the other ways. */
export const SITE = process.env.EXPO_PUBLIC_KAMO_SITE || '';
/** Opens the website over the app, on the right screen, with the question copied and ready to paste. */
export async function toSite(q = '', view: 'talk' | 'learn' | 'exams' | 'setup' = 'talk') {
  if (!SITE) return openSheet('key', { q });
  try { if (q) await Clipboard.setStringAsync(q); await WebBrowser.openBrowserAsync(`${SITE}#${view}`, { showTitle: true, enableDefaultShareMenuItem: false }); }
  catch { toast('That didn’t open. Check your internet, then try again.'); }
}
