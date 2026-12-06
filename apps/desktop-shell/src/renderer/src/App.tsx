import { Desktop } from './desktop/Desktop';
import { AppHost } from './apps/AppHost';
import { CaptureOverlay } from './capture/CaptureOverlay';

type Route =
  { kind: 'desk' } | { kind: 'capture'; id: string | null } | { kind: 'app'; appId: string };

function route(): Route {
  const hash = window.location.hash.replace(/^#/, '') || '/desk';
  if (hash.startsWith('/capture')) {
    return { kind: 'capture', id: new URLSearchParams(window.location.search).get('id') };
  }
  const match = /^\/app\/([\w-]+)$/.exec(hash);
  if (match) return { kind: 'app', appId: match[1] };
  return { kind: 'desk' };
}

export function App() {
  const current = route();
  if (current.kind === 'capture') return <CaptureOverlay id={current.id} />;
  if (current.kind === 'app') return <AppHost appId={current.appId} />;
  return <Desktop />;
}
