import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProfileSettingsPanel } from '../components/auth/ProfileSettingsPanel';

export function DashboardSettingsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="border-b border-[var(--rf-border-subtle)] pb-3">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rf-border)] bg-[var(--rf-surface)] px-4 py-1.5 text-xs font-semibold text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>내 등반으로 돌아가기</span>
        </Link>
      </div>

      <ProfileSettingsPanel />
    </div>
  );
}
