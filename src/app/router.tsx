import { Navigate, createHashRouter } from 'react-router';
import { Layout } from '@/app/Layout';
import { BookletPage } from '@/pages/BookletPage';
import { WelfarePage } from '@/pages/WelfarePage';
import { BreedingPage } from '@/pages/BreedingPage';
import { DiseasesPage } from '@/pages/DiseasesPage';
import { HistoryPage } from '@/pages/HistoryPage';
import { HousePage } from '@/pages/HousePage';
import { CostReportPage, MoneyPage, PricesPage } from '@/pages/MoneyPage';
import { PetPage } from '@/pages/PetPage';
import { PetsPage } from '@/pages/PetsPage';
import { TodayPage } from '@/pages/TodayPage';
import { VetReportPage } from '@/pages/VetReportPage';

// Hash routing: GitHub Pages serves one index.html and has no rewrite for deep links.
export const router = createHashRouter([{
  element: <Layout />,
  children: [
    { index: true, element: <TodayPage /> },
    { path: 'bichos', element: <PetsPage /> },
    { path: 'bichos/:id/caderneta', element: <BookletPage /> },
    { path: 'bichos/:id/bem-estar', element: <WelfarePage /> },
    { path: 'bichos/:id/doencas', element: <DiseasesPage /> },
    { path: 'bichos/:id/cruzamento', element: <BreedingPage /> },
    { path: 'bichos/:id/:aba?', element: <PetPage /> },
    { path: 'casa', element: <HousePage /> },
    { path: 'gastos', element: <MoneyPage /> },
    { path: 'gastos/precos', element: <PricesPage /> },
    { path: 'gastos/relatorio', element: <CostReportPage /> },
    { path: 'historico', element: <HistoryPage /> },
    { path: 'relatorio', element: <VetReportPage /> },
    { path: '*', element: <Navigate to="/" replace /> },
  ],
}]);
