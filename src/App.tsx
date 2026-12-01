import { AppLayout } from '@/components/AppLayout';
import { HomePage } from '@/modules/HomePage';
import { ModulePage } from '@/modules/ModulePage';
import { PlaygroundPage } from '@/modules/PlaygroundPage';
import type { Route } from '@/modules/route';
import { useHashRoute } from '@/modules/useHashRoute';

function Page({ route }: { route: Route }) {
  if (route.kind === 'home') return <HomePage />;
  // Temporary page, not in the menu; removed in step 11.
  if (route.id === 'playground') return <PlaygroundPage />;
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
