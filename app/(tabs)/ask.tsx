import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowUp, Camera, Copy, Image as Img, Lightbulb, SquarePen, Square, X } from 'lucide-react-native';
import { setChat, useChat } from '@/core/chat';
import { hasKey, why } from '@/core/claude';
import { restore, snap, toast, useKamo } from '@/core/data';
import { talk } from '@/core/teach';
import { words } from '@/core/text';
import type { Msg } from '@/core/types';
import { useKeyboard, useQuit } from '@/ui/hooks';
import { Kamo } from '@/ui/Kamo';
import { Bar, Dots, Icon, Row, T, buzz } from '@/ui/kit';
import { SITE, toSite } from '@/ui/site';
import { pickPhotos, takePhoto, type Picked } from '@/ui/pick';
import { Md } from '@/ui/Rich';
import { F, useTheme } from '@/ui/theme';

export default function Ask() {
  const { P } = useKamo(), { list, hints } = useChat(), c = useTheme(), i = useSafeAreaInsets(), up = useKeyboard(), quit = useQuit();
  const [t, setT] = useState(''), [pic, setPic] = useState<Picked | null>(null), [live, setLive] = useState<string | null>(null), [, h] = useState(0), sc = useRef<React.ComponentRef<typeof ScrollView>>(null), stick = useRef(true);
  const photo = (f: () => Promise<any>) => async () => { try { const r = await f(); const p = Array.isArray(r) ? r[0] : r; if (p) setPic(p); } catch (e) { toast(why(e)); } };
  const send = async (q = t) => {
    const text = q.trim() || (pic ? 'Help me with this.' : '');
    if (!text || live != null) return;
    if (!hasKey()) { setT(''); return toSite(text); }
    const p = pic, hist: Msg[] = [...useChat.getState().list, { role: 'user', content: text, pic: p?.uri }];
    setChat(hist); setT(''); setPic(null); setLive(''); stick.current = true;
    const before = snap(); let changed = false, seen = '';
    try {
      const r = await talk(hist.map(({ role, content }) => ({ role, content })), useChat.getState().hints, p?.file ? [p.file] : [], (x) => { seen = x; setLive(x); }, () => { changed = true; }, quit.start());
      setChat([...hist, { role: 'assistant', content: r.text || 'Done.', changed }]);
      buzz.tap();
    } catch (e) {
      const stopped = quit.gone();
      if (seen) setChat([...hist, { role: 'assistant', content: seen, changed }]);
      else { setChat(hist.slice(0, -1)); setT(text); setPic(p); }
      if (!stopped) toast(why(e));
    }
    setLive(null);
    if (changed) toast('Your plan was changed', () => restore(before));
  };
  useEffect(() => { if (stick.current) setTimeout(() => sc.current?.scrollToEnd({ animated: true }), 60); }, [list.length, live, up]);
  // On the website, photos are added there, and it keeps a plan of its own.
  const web = !hasKey() && !!SITE;
  const s = P.subs[0]?.name, ideas = [web ? (s ? `Test me on ${s}, one question at a time.` : 'Help me make a study plan I can keep.') : 'I have a shift on Friday from 2 to 6. Move my study.', s ? `What should I focus on in ${s}?` : 'How should I start studying?', 'Explain something I find hard, one step at a time.'];
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.bg, paddingTop: i.top }}>
      <Bar left={<View style={{ paddingLeft: 6 }}><T k="title">Ask</T></View>} right={<><Icon icon={Lightbulb} label={hints ? 'Hints only is on' : 'Give me hints, not answers'} tone="plain" on={hints} onPress={() => { useChat.setState({ hints: !hints }); toast(hints ? 'Full answers' : 'Hints only, so you work it out'); }} />{list.length ? <Icon icon={SquarePen} label="New chat" tone="plain" onPress={() => { const old = list; quit.stop(); setChat([]); toast('New chat', () => setChat(old)); }} /> : null}</>} />
      <ScrollView ref={sc} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 20, gap: 22, maxWidth: 640, width: '100%', alignSelf: 'center' }}
        scrollEventThrottle={100} onScroll={({ nativeEvent: e }) => { stick.current = e.contentSize.height - e.contentOffset.y - e.layoutMeasurement.height < 90; }}>
        {!list.length && live == null ? (
          <View>
            {up ? null : <View style={{ alignItems: 'center', marginTop: 4 }}><Kamo width={230} /></View>}
            <T k="head" style={{ marginTop: 14 }}>{web ? 'What would you like to understand?' : 'A question, a photo of one, or a change to your week.'}</T>
            {web ? <T mute style={{ marginTop: 6 }}>Kamo’s website opens to answer. Your question is copied, so just paste it.</T> : null}
            <View style={{ marginTop: 6 }}>{ideas.map((q, n) => <Row key={q} title={q} last={n === 2} onPress={() => send(q)} />)}</View>
          </View>
        ) : null}
        {list.map((m, n) => m.role === 'user' ? (
          <View key={n} style={{ alignSelf: 'flex-end', maxWidth: '86%', gap: 6, alignItems: 'flex-end' }}>
            {m.pic ? <Image source={{ uri: m.pic }} style={{ width: 170, height: 170, borderRadius: 20 }} contentFit="cover" accessibilityLabel="Your photo" /> : null}
            <View style={{ backgroundColor: c.ink, borderRadius: 22, borderBottomRightRadius: 7, paddingHorizontal: 17, paddingVertical: 11 }}><T selectable style={{ color: c.dark ? '#10131c' : '#fff' }}>{m.content}</T></View>
          </View>
        ) : (
          <View key={n}><Md>{m.content}</Md><View style={{ marginLeft: -12, marginTop: 2 }}><Icon icon={Copy} label="Copy" tone="plain" size={42} onPress={() => { Clipboard.setStringAsync(words(m.content)); toast('Copied'); }} /></View></View>
        ))}
        {live != null ? (live ? <Md busy>{live}</Md> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Kamo pose="think" width={96} /><Dots color={c.mute} /></View>) : null}
      </ScrollView>
      <View style={{ paddingHorizontal: 14, paddingTop: 6, paddingBottom: up ? 10 : Math.max(i.bottom + 8, 14) + 74, maxWidth: 640, width: '100%', alignSelf: 'center', gap: 8 }}>
        {pic ? <View style={{ width: 82 }}><Image source={{ uri: pic.uri }} style={{ width: 76, height: 76, borderRadius: 16 }} contentFit="cover" /><View style={{ position: 'absolute', right: -8, top: -10 }}><Icon icon={X} label="Remove photo" tone="solid" size={34} onPress={() => setPic(null)} /></View></View> : null}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', backgroundColor: c.dark ? c.sheet : '#f7f9fd', borderRadius: 28, padding: 5 }}>
          {web ? <View style={{ width: 12 }} /> : <Icon icon={Camera} label="Take a photo" tone="plain" size={46} onPress={photo(takePhoto)} />}
          {t || web ? null : <Icon icon={Img} label="Choose a photo" tone="plain" size={46} onPress={photo(() => pickPhotos())} />}
          <TextInput accessibilityLabel="Message" value={t} onChangeText={setT} placeholder="Message" placeholderTextColor={c.mute} multiline maxFontSizeMultiplier={1.35} onContentSizeChange={() => h((n) => n + 1)}
            style={[{ flex: 1, minHeight: 46, maxHeight: 140, paddingHorizontal: 6, paddingTop: 11, paddingBottom: 11, color: c.ink, fontFamily: F.r, fontSize: 17 }, Platform.OS === 'web' && ({ outlineStyle: 'none', height: 46 } as any)]} />
          {live != null ? <Icon icon={Square} label="Stop" tone="solid" size={46} onPress={quit.stop} /> : <Icon icon={ArrowUp} label="Send" tone="blue" size={46} disabled={!t.trim() && !pic} onPress={() => send()} />}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
