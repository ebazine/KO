import {createRoot} from 'react-dom/client';
import '@fontsource/big-shoulders-display/latin-700.css';
import '@fontsource/big-shoulders-display/latin-800.css';
import '@fontsource/big-shoulders-display/latin-900.css';
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '@fontsource/plus-jakarta-sans/latin-800.css';
import '@fontsource/barlow-condensed/latin-900.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import App from './App.tsx';
import './index.css';

// The ring is drawn on canvas, which will not fetch a font by itself.
['700', '800', '900'].forEach((weight) => {
  void document.fonts?.load(`${weight} 40px "Big Shoulders Display"`);
});

createRoot(document.getElementById('root')!).render(<App />);
