import { Navigate, createHashRouter } from 'react-router';
import { Layout } from '@/app/Layout';
import { FoodPage } from '@/pages/FoodPage';
import { PetFormPage } from '@/pages/PetFormPage';
import { PetsPage } from '@/pages/PetsPage';
import { TodayPage } from '@/pages/TodayPage';

// Hash routing: GitHub Pages serves one index.html and has no rewrite for deep links.
export const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <TodayPage /> },
      { path: 'bichos', element: <PetsPage /> },
      { path: 'bichos/novo', element: <PetFormPage /> },
      { path: 'bichos/:id', element: <PetFormPage /> },
      { path: 'bichos/:id/comida', element: <FoodPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
