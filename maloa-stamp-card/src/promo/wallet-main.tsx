import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '../index.css';
import './promo.css';
import { WalletPromo } from "./WalletPromo";

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <WalletPromo />
  </StrictMode>,
);
