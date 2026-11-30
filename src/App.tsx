import { HashRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from './state/AppStore';
import Layout from './components/Layout';
import Home from './pages/Home';
import Settings from './pages/Settings';
import Placeholder from './pages/Placeholder';
import StudyExam from './pages/StudyExam';
import StudySubtopic from './pages/StudySubtopic';
import TryoutSelect from './pages/TryoutSelect';
import TryoutRun from './pages/TryoutRun';
import Result from './pages/Result';
import History from './pages/History';
import YoutubeListening from './pages/YoutubeListening';

export default function App() {
  return (
    <AppProvider>
      <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/belajar/:exam" element={<StudyExam />} />
            <Route path="/belajar/:exam/:section/:subtopic" element={<StudySubtopic />} />
            <Route path="/tryout/jalan" element={<TryoutRun />} />
            <Route path="/tryout/:exam" element={<TryoutSelect />} />
            <Route path="/hasil/:attemptId" element={<Result />} />
            <Route path="/riwayat" element={<History />} />
            <Route path="/listening-youtube" element={<YoutubeListening />} />
            <Route path="/pengaturan" element={<Settings />} />
            <Route path="*" element={<Placeholder title="Halaman tidak ditemukan" />} />
          </Routes>
        </Layout>
      </HashRouter>
    </AppProvider>
  );
}
