import { useEffect, useRef, type ComponentType, type Ref } from 'react';
import { WebView as Web, type WebViewProps } from 'react-native-webview';
import page from './scene';

export type SceneMsg = { ready?: 1; no3d?: 1; kamo?: 1; block?: string };
// The package's own types do not fit this React version.
const WebView = Web as unknown as ComponentType<WebViewProps & { ref?: Ref<{ injectJavaScript(s: string): void }> }>;
const SRC = { html: page };
/** The website's own 3D scene, packed into the app: works with no internet. */
export default function Scene({ data, onMsg, onLost }: { data: object; onMsg: (m: SceneMsg) => void; onLost: () => void }) {
  const w = useRef<{ injectJavaScript(s: string): void }>(null), up = useRef(false), s = JSON.stringify(data).replace(/</g, '\\u003c');
  const send = () => w.current?.injectJavaScript(`typeof set==='function'&&set(${s});true`);
  useEffect(() => { if (up.current) send(); }, [s]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <WebView ref={w} source={SRC} originWhitelist={['*']} style={{ flex: 1, backgroundColor: 'transparent' }} androidLayerType="hardware" scrollEnabled={false} overScrollMode="never" bounces={false}
      setSupportMultipleWindows={false} allowFileAccess={false} textZoom={100} showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}
      onShouldStartLoadWithRequest={(r) => /^(about:|data:)/.test(r.url)}
      onRenderProcessGone={onLost} onContentProcessDidTerminate={onLost}
      onMessage={(e) => { let m: SceneMsg; try { m = JSON.parse(e.nativeEvent.data); } catch { return; } if (m.ready) { up.current = true; send(); } onMsg(m); }} />
  );
}
