import { Desktop } from './desktop/Desktop';
import { AppHost } from './apps/AppHost';

function route(): { kind: 'desk' } | { kind: 'app'; appId: string } {
  const hash = window.location.hash.replace(/^#/, '') || '/desk';
  const match = /^\/app\/([\w-]+)$/.exec(hash);
  if (match) return { kind: 'app', appId: match[1] };
  return { kind: 'desk' };
}

export function App() {
  const current = route();
  if (current.kind === 'app') return <AppHost appId={current.appId} />;
  return <Desktop />;
}
