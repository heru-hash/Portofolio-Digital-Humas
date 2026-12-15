/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HumasProvider, useHumas } from './context/HumasContext';
import { Navbar } from './components/Navbar';
import { HeroAndStats } from './components/HeroAndStats';
import { MouRepositorySection } from './components/MouRepositorySection';
import { ActivityGallerySection } from './components/ActivityGallerySection';
import { PublicationProofsSection } from './components/PublicationProofsSection';
import { InquiryFormSection } from './components/InquiryFormSection';
import { AdminWorkspace } from './components/AdminWorkspace';
import { AdminLoginModal } from './components/AdminLoginModal';
import { Footer } from './components/Footer';

const HumasShell: React.FC = () => {
  const { isAuthorizedStaff } = useHumas();
  const [viewMode, setViewMode] = useState<'public' | 'admin'>('public');
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  const effectiveView = viewMode === 'admin' && isAuthorizedStaff ? 'admin' : 'public';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-100">
      <Navbar
        viewMode={effectiveView}
        onSetViewMode={setViewMode}
        onOpenLogin={() => setLoginModalOpen(true)}
      />

      {effectiveView === 'admin' ? (
        <AdminWorkspace onBackToPublic={() => setViewMode('public')} />
      ) : (
        <main className="flex-1">
          <HeroAndStats />
          <MouRepositorySection />
          <ActivityGallerySection />
          <PublicationProofsSection />
          <InquiryFormSection />
        </main>
      )}

      <Footer
        onOpenAdmin={() => {
          if (isAuthorizedStaff) {
            setViewMode('admin');
          } else {
            setLoginModalOpen(true);
          }
        }}
      />

      <AdminLoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onSuccess={() => {
          setLoginModalOpen(false);
          setViewMode('admin');
        }}
      />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <HumasProvider>
        <HumasShell />
      </HumasProvider>
    </ErrorBoundary>
  );
}
