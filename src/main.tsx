import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { createApplication } from './composition';
import { Brand } from './presentation/components/Brand';
import './presentation/styles/global.css';
import './presentation/styles/card.css';
import './presentation/styles/pages.css';
import './presentation/styles/responsive.css';

async function bootstrapApplication() {
  const rootElement = document.getElementById('root');

  if (!rootElement) {
    throw new Error('The application root element is missing.');
  }

  try {
    const application = await createApplication();
    createRoot(rootElement).render(
      <StrictMode>
        <App application={application} />
      </StrictMode>,
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown startup error.';
    createRoot(rootElement).render(
      <main className="startup-screen">
        <Brand />
        <div className="startup-screen__message">
          <h1>Cardforge could not start</h1>
          <p>{errorMessage}</p>
        </div>
      </main>,
    );
  }
}

bootstrapApplication();
