import '@fontsource-variable/playfair-display/wght.css';
import '@fontsource-variable/playfair-display/wght-italic.css';
import '@fontsource-variable/geist/wght.css';
import '@fontsource/anton/400.css';
import './index.css';
import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import CustomerApp from './customer/CustomerApp';

// Staff and admin code (incl. the QR decoder) is only downloaded on those routes.
const StaffApp = lazy(() => import('./staff/StaffApp'));
const AdminApp = lazy(() => import('./admin/AdminApp'));

const path = location.pathname.replace(/\/+$/, '');
const App = path === '/staff' ? StaffApp : path === '/admin' ? AdminApp : CustomerApp;
if (path === '/staff' || path === '/admin') document.title = `Morberry – ${path === '/staff' ? 'Kasse' : 'Verwaltung'}`;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>
      <App />
    </Suspense>
  </StrictMode>,
);
