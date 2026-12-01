import { Navigate, Route, Routes } from 'react-router-dom';
import { Shell } from './components/Shell';
import { CreatorPage } from './pages/CreatorPage';
import { DocsPage } from './pages/DocsPage';
import { WorkspacePage } from './pages/WorkspacePage';

export function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/" element={<WorkspacePage />} />
        <Route path="/docs" element={<DocsPage />} />
        <Route path="/creator" element={<CreatorPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  );
}
