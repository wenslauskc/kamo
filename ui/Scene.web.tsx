import { useEffect, useRef } from 'react';
import page from './scene';
import type { SceneMsg } from './Scene';

export default function Scene({ data, onMsg }: { data: object; onMsg: (m: SceneMsg) => void; onLost: () => void }) {
  const f = useRef<HTMLIFrameElement>(null), up = useRef(false), d = useRef(data), s = JSON.stringify(data); d.current = data;
  const send = () => f.current?.contentWindow?.postMessage({ scene: d.current }, '*');
  useEffect(() => { const h = (e: MessageEvent) => { if (e.source !== f.current?.contentWindow) return; if (e.data.ready) { up.current = true; send(); } onMsg(e.data); }; addEventListener('message', h); return () => removeEventListener('message', h); });
  useEffect(() => { if (up.current) send(); }, [s]);
  return <iframe ref={f} srcDoc={page} title="Kamo on the compass of your day" style={{ border: 0, width: '100%', height: '100%', background: 'transparent' }} />;
}
