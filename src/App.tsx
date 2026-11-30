import { HashRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from './state/AppStore';
import Layout from './components/Layout';
import Home from './pages/Home';
import Settings from './pages/Settings';
import Placeholder from './pages/Placeholder';
import StudyExam from './pages/StudyExam';
import StudySubtopic from './pages/StudySubtopic';

export default function App() {
  return (
    <AppProvider>
      <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/belajar/:exam" element={<StudyExam />} />
            <Route path="/belajar/:exam/:section/:subtopic" element={<StudySubtopic />} />
            <Route path="/tryout/jalan" element={<Placeholder title="Tryout berjalan" />} />
            <Route path="/tryout/:exam" element={<Placeholder title="Tryout" />} />
            <Route path="/hasil/:attemptId" element={<Placeholder title="Hasil" />} />
            <Route path="/riwayat" element={<Placeholder title="Riwayat" />} />
            <Route path="/listening-youtube" element={<Placeholder title="Listening YouTube" />} />
            <Route path="/pengaturan" element={<Settings />} />
            <Route path="*" element={<Placeholder title="Halaman tidak ditemukan" />} />
          </Routes>
        </Layout>
      </HashRouter>
    </AppProvider>
  );
}
