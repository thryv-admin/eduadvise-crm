'use client';

import { PopupProvider } from './components/PopupProvider';
import StudentDashboardContent from './components/StudentDashboardContent';
import './styles/theme.css';

export default function StudentDashboard() {
  return (
    <PopupProvider>
      <StudentDashboardContent />
    </PopupProvider>
  );
}
