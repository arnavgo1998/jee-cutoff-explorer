import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { Header } from './components/Layout/Header';
import { Footer } from './components/Layout/Footer';

const Home = lazy(() => import('./pages/Home').then(m => ({ default: m.Home })));
const Results = lazy(() => import('./pages/Results').then(m => ({ default: m.Results })));
const InstituteDetail = lazy(() => import('./pages/InstituteDetail').then(m => ({ default: m.InstituteDetail })));
const Compare = lazy(() => import('./pages/Compare').then(m => ({ default: m.Compare })));
const ShortlistPage = lazy(() => import('./pages/Shortlist').then(m => ({ default: m.ShortlistPage })));

function Loader() {
  return (
    <div className="min-h-[calc(100vh-56px)] flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-bg text-text flex flex-col">
        <Header />
        <main className="flex-1">
          <Suspense fallback={<Loader />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/results" element={<Results />} />
              <Route path="/institute/:code" element={<InstituteDetail />} />
              <Route path="/compare" element={<Compare />} />
              <Route path="/shortlist" element={<ShortlistPage />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
