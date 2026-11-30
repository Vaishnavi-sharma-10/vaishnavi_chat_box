import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { HomePage } from '../pages/HomePage';
import { DiscoverPage } from '../pages/DiscoverPage';
import { MyWorkspacesPage } from '../pages/MyWorkspacesPage';
import { WorkspacePage } from '../pages/WorkspacePage';
import { SettingsPage } from '../pages/SettingsPage';
import { ChatPage } from '../chat/pages/ChatPage';

export function AppRouter() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/chat/:id" element={<ChatPage />} />
        <Route path="/discover" element={<DiscoverPage />} />
        <Route path="/workspaces" element={<MyWorkspacesPage />} />
        <Route path="/workspace/:id" element={<WorkspacePage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}
