import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ShieldCheck, X } from 'lucide-react';
import { toast } from 'react-toastify';
import { EmptyState } from '../components/common/EmptyState';
import { fetchAllUsers, updateUserType } from '../services/authApi';
import {
  approveSpotSubmission,
  fetchSpotSubmissions,
  rejectSpotSubmission,
} from '../services/submissionApi';
import type { UserType } from '../types';
import { extractErrorMessage } from '../utils/errorMessage';

export function AdminPage() {
  const queryClient = useQueryClient();

  const { data: submissions = [], isLoading: loadingSubs } = useQuery({
    queryKey: ['admin-submissions'],
    queryFn: () => fetchSpotSubmissions(),
  });

  const { data: users = [], isLoading: loadingUsers } = useQuery({
    queryKey: ['admin-users'],
    queryFn: fetchAllUsers,
  });

  const handleApprove = async (id: string) => {
    try {
      await approveSpotSubmission(id);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-submissions'] }),
        queryClient.invalidateQueries({ queryKey: ['spots'] }),
      ]);
      toast.success('제보가 승인되어 등반지 목록에 등록되었습니다.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleReject = async (id: string) => {
    try {
      await rejectSpotSubmission(id, '기준 정보 보완 필요');
      await queryClient.invalidateQueries({ queryKey: ['admin-submissions'] });
      toast.info('제보가 거절 처리되었습니다.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleRoleToggle = async (userId: string, nextType: UserType) => {
    try {
      await updateUserType(userId, nextType);
      await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('사용자 역할이 변경되었습니다.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-slate-900 p-6 text-white shadow-sm">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-teal-300">
          <ShieldCheck className="h-4 w-4" />
          <span>Admin Console (RBAC & Transaction)</span>
        </p>
        <h1 className="mt-1 text-2xl font-bold">등반지 제보 검수 및 사용자 관리</h1>
      </section>

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">제보 검수 목록</h2>
        {loadingSubs ? (
          <p className="text-sm text-slate-500">불러오는 중...</p>
        ) : submissions.length === 0 ? (
          <EmptyState
            title="등록된 제보가 없습니다"
            description="사용자가 신규 등반지를 제보하면 이곳에 표시됩니다."
          />
        ) : (
          <div className="space-y-2">
            {submissions.map((sub) => (
              <div
                key={sub.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {sub.name}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {sub.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {sub.region} · {sub.address} · 제보자: {sub.submitterName} (
                    {sub.submitterEmail})
                  </p>
                </div>

                {sub.status === 'pending' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleApprove(sub.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>승인</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleReject(sub.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>거절</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">활성 사용자 역할 관리</h2>
        {loadingUsers ? (
          <p className="text-sm text-slate-500">불러오는 중...</p>
        ) : users.length === 0 ? (
          <EmptyState
            title="활성 사용자가 없습니다"
            description="가입된 사용자가 없습니다."
          />
        ) : (
          <div className="space-y-2">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {u.name}
                  </p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void handleRoleToggle(
                      u.id,
                      u.userType === 'admin' ? 'user' : 'admin',
                    )
                  }
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  현재: {u.userType} (전환)
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
