'use client';

import { PopupProvider } from './components/PopupProvider';
import CounselorDashboardContent from './components/CounselorDashboardContent';
import './styles/dashboard.css';

export default function CounselorDashboard() {
  return (
    <PopupProvider>
      <CounselorDashboardContent />
    </PopupProvider>
  );
}