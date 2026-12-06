import '@l11/tokens/tokens.css';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/shell.css';
import './styles/apps.css';

const container = document.getElementById('root');
if (!container) throw new Error('élément #root absent');

createRoot(container).render(<App />);
