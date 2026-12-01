import { AppLayout } from '@/components/AppLayout';
import { HomePage } from '@/modules/HomePage';
import { ModulePage } from '@/modules/ModulePage';
import { useHashRoute } from '@/modules/useHashRoute';

function App() {
  const route = useHashRoute();

  return (
    <AppLayout route={route}>
      {route.kind === 'home' ? (
        <HomePage />
      ) : (
        <ModulePage key={route.id} id={route.id} />
      )}
    </AppLayout>
  );
}

export default App;
