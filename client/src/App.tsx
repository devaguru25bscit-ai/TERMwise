import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';

import { LandingPage } from './pages/LandingPage';
import { LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage, VerifyEmailPage } from './pages/AuthPages';
import { NotesLibraryPage } from './pages/NotesLibraryPage';
import { NoteDetailPage } from './pages/NoteDetailPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { PracticalExamplesPage } from './pages/PracticalExamplesPage';
import { QuizzesPage } from './pages/QuizzesPage';
import { FlashcardsPage } from './pages/FlashcardsPage';
import { PracticeActivitiesPage } from './pages/PracticeActivitiesPage';
import { BookmarksPage } from './pages/BookmarksPage';
import { IndianLawPage } from './pages/IndianLawPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { StaticLegalPage, ContactPage } from './pages/StaticLegalPages';

export function App() {
  const isFileOrMobile = import.meta.env.VITE_STANDALONE_MOBILE === 'true' || (typeof window !== 'undefined' && window.location.protocol === 'file:');
  const Router = isFileOrMobile ? HashRouter : BrowserRouter;

  return (
    <Router>
      <ToastProvider>
        <AuthProvider>
          <Layout>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />

              <Route path="/notes" element={<NotesLibraryPage />} />
              <Route path="/notes/:slug" element={<NoteDetailPage />} />
              <Route path="/examples" element={<PracticalExamplesPage />} />
              <Route path="/quizzes" element={<QuizzesPage />} />
              <Route path="/flashcards" element={<FlashcardsPage />} />
              <Route path="/activities" element={<PracticeActivitiesPage />} />
              <Route path="/indian-law" element={<IndianLawPage />} />

              <Route path="/dashboard" element={<ProtectedRoute><StudentDashboardPage /></ProtectedRoute>} />
              <Route path="/bookmarks" element={<ProtectedRoute><BookmarksPage /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
              <Route path="/admin" element={<ProtectedRoute requireAdmin><AdminDashboardPage /></ProtectedRoute>} />

              <Route path="/legal/privacy" element={<StaticLegalPage type="privacy" />} />
              <Route path="/legal/terms" element={<StaticLegalPage type="terms" />} />
              <Route path="/legal/disclaimer" element={<StaticLegalPage type="disclaimer" />} />
              <Route path="/contact" element={<ContactPage />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </AuthProvider>
      </ToastProvider>
    </Router>
  );
}

export default App;
