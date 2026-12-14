import { createRoot } from 'react-dom/client';
import App from './App';
import { initNativeShell } from './lib/native';
import './index.css';
import './styles/ios.css';
import './styles/glass.css';

void initNativeShell();

createRoot(document.getElementById('root')!).render(<App />);
