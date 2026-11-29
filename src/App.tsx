import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect, lazy, Suspense } from 'react';
import TouchFeedback from './components/TouchFeedback';
import { markSiteReady } from './lib/siteReady';
import { TransitionOverlay, TransitionProvider } from './components/PageTransition';
import './styles/optimizations.css';

const Index          = lazy(() => import('./pages/Index'));
const NotFound       = lazy(() => import('./pages/NotFound'));
const ProjectsPage   = lazy(() => import('./pages/ProjectsPage'));
const ProjectsBookPage = lazy(() => import('./pages/ProjectsBookPage'));

const queryClient = new QueryClient();

const Fallback = () => (
  <div className="min-h-screen bg-[#0B0B0C] flex items-center justify-center">
    <div className="w-8 h-8 rounded-full border border-white/20 border-t-[#A3E635] animate-spin" />
  </div>
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={
      <Suspense fallback={<Fallback />}><Index /></Suspense>
    } />
    <Route path="/projects/list" element={
      <Suspense fallback={<Fallback />}><ProjectsPage /></Suspense>
    } />
    <Route path="/projects" element={
      <Suspense fallback={<Fallback />}><ProjectsBookPage /></Suspense>
    } />
    <Route path="/hero2" element={<Navigate to="/" replace />} />
    <Route path="/project2" element={<Navigate to="/projects" replace />} />
    <Route path="/project"  element={<Navigate to="/projects" replace />} />
    <Route path="*" element={
      <Suspense fallback={<Fallback />}><NotFound /></Suspense>
    } />
  </Routes>
);

const App = () => {
  useEffect(() => {
    let stop: (() => void) | undefined;
    const ric = (window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const start = () => import('./lib/easter').then((m) => { stop = m.installEggs(); });
    const id = ric ? ric(start, { timeout: 6000 }) : window.setTimeout(start, 4000);
    return () => { stop?.(); if (!ric) window.clearTimeout(id); };
  }, []);

  // The only loader is the home hero's own (the needle stitching the name), and it plays once per
  // session, on the first visit to /. Every other page opens straight away.
  useEffect(() => {
    markSiteReady();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <TouchFeedback />
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <ScrollToTop />
          <TransitionProvider>
            {/* The overlay sits above everything — always in the DOM */}
            <TransitionOverlay />
            <AppRoutes />
          </TransitionProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
