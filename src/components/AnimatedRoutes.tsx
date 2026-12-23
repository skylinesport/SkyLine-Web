import { Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { PageTransition } from './PageTransition';
import Index from '@/pages/Index';
import ResetPassword from '@/pages/ResetPassword';
import Terms from '@/pages/Terms';
import Privacy from '@/pages/Privacy';
import DeleteAccount from '@/pages/DeleteAccount';
import Ambassadors from '@/pages/Ambassadors';
import Download from '@/pages/Download';
import Clan from '@/pages/Clan';
import NotFound from '@/pages/NotFound';
import { AMBASSADORS_ENABLED } from '@/lib/features';

export function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route
          path="/"
          element={
            <PageTransition>
              <Index />
            </PageTransition>
          }
        />
        <Route
          path="/reset-password"
          element={
            <PageTransition>
              <ResetPassword />
            </PageTransition>
          }
        />
        <Route
          path="/terms"
          element={
            <PageTransition>
              <Terms />
            </PageTransition>
          }
        />
        <Route
          path="/privacy"
          element={
            <PageTransition>
              <Privacy />
            </PageTransition>
          }
        />
        <Route
          path="/delete-account"
          element={
            <PageTransition>
              <DeleteAccount />
            </PageTransition>
          }
        />
        {/* Campus Ambassadors — hidden until real photos are ready
            (AMBASSADORS_ENABLED in lib/features). While off, /ambassadors
            falls through to NotFound. */}
        {AMBASSADORS_ENABLED && (
          <Route
            path="/ambassadors"
            element={
              <PageTransition>
                <Ambassadors />
              </PageTransition>
            }
          />
        )}
        <Route
          path="/download"
          element={
            <PageTransition>
              <Download />
            </PageTransition>
          }
        />
        {/* Public clan page — the human landing for a shared clan link.
            Crawlers are served OG tags by the edge middleware instead. */}
        <Route
          path="/clan/:tag"
          element={
            <PageTransition>
              <Clan />
            </PageTransition>
          }
        />
        <Route
          path="*"
          element={
            <PageTransition>
              <NotFound />
            </PageTransition>
          }
        />
      </Routes>
    </AnimatePresence>
  );
}
