import { lazy, Suspense } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { PageFallback } from '@/components/PageFallback';
import { HomePage } from '@/modules/HomePage';
import { ModulePage } from '@/modules/ModulePage';
import type { Route } from '@/modules/route';
import { useHashRoute } from '@/modules/useHashRoute';

// Temporary page, not in the menu; removed in step 11. Lazy, so the editors
// and mathjs are not part of the initial bundle.
const PlaygroundPage = lazy(() =>
  import('@/modules/PlaygroundPage').then((module) => ({
    default: module.PlaygroundPage,
  })),
);

function Page({ route }: { route: Route }) {
  if (route.kind === 'home') return <HomePage />;
  if (route.id === 'playground') {
    return (
      <Suspense fallback={<PageFallback />}>
        <PlaygroundPage />
      </Suspense>
    );
  }
  return <ModulePage key={route.id} id={route.id} />;
}

function App() {
  const route = useHashRoute();

  return (
    <AppLayout route={route}>
      <Page route={route} />
    </AppLayout>
  );
}

export default App;
