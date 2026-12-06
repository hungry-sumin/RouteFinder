import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../contexts/AuthContext';
import { CREW_META_QUERY_KEY } from '../../hooks/useCrewMetaMap';
import { joinGroup } from '../../services/communityApi';
import type { ClimbingGroup } from '../../types';
import {
  addPendingJoinRequest,
  findGroupByEntryCode,
  type CrewType,
} from '../../utils/crewMetaStorage';
import { extractErrorMessage } from '../../utils/errorMessage';

interface MessengerJoinViewProps {
  groups: ClimbingGroup[];
  joinedGroupIds: Set<string>;
  onBack: () => void;
  onJoined: () => void;
}

export function MessengerJoinView({
  groups,
  joinedGroupIds,
  onBack,
  onJoined,
}: MessengerJoinViewProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [crewType, setCrewType] = useState<CrewType>('crew');
  const [entryCode, setEntryCode] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatusNotice(null);

    if (!user) {
      toast.info('로그인 후 참여할 수 있습니다.');
      return;
    }

    const found = findGroupByEntryCode(groups, entryCode);
    if (!found) {
      toast.error('일치하는 입장코드의 크루/단체를 찾을 수 없습니다.');
      return;
    }

    const { group, meta } = found;

    if (meta && meta.crewType !== crewType) {
      toast.error(
        `선택하신 유형이 일치하지 않습니다. (${
          meta.crewType === 'crew' ? '크루' : '단체'
        } 선택 필요)`,
      );
      return;
    }

    if (joinedGroupIds.has(group.id) || group.createdBy === user.id) {
      toast.info('이미 참여 중인 크루/단체입니다.');
      return;
    }

    if (meta?.pinCode && meta.pinCode !== pinCode.trim()) {
      toast.error('비밀번호가 일치하지 않습니다.');
      return;
    }

    if (meta?.joinPolicy === 'approval') {
      addPendingJoinRequest(group.id, {
        userId: user.id,
        userName: user.name,
        userAvatar: user.avatar,
      });
      await queryClient.invalidateQueries({ queryKey: CREW_META_QUERY_KEY });
      setStatusNotice(
        `'${meta.titleOverride || group.title}'에 승인 대기 요청이 접수되었습니다. 방장 승인 후 참여가 완료됩니다.`,
      );
      toast.info('가입 승인 대기 요청이 등록되었습니다.');
      return;
    }

    setSubmitting(true);
    try {
      await joinGroup(group.id);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['my-joined-groups', user.id] }),
        queryClient.invalidateQueries({ queryKey: ['groups'] }),
        queryClient.invalidateQueries({ queryKey: CREW_META_QUERY_KEY }),
      ]);
      toast.success(`'${meta?.titleOverride || group.title}'에 참여했습니다.`);
      onJoined();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col overflow-y-auto p-4">
      <div className="relative flex items-center justify-center pb-2.5">
        <button
          type="button"
          onClick={onBack}
          className="absolute left-0 rounded-full p-1 text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]"
          aria-label="뒤로가기"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h2 className="text-base font-bold text-[var(--rf-text)]">
          등반 크루/단체 참여하기
        </h2>
      </div>
      <div className="mb-4 h-[2px] w-full bg-[var(--rf-border)]" />

      <form
        onSubmit={handleSubmit}
        className="flex flex-1 flex-col justify-between gap-4"
      >
        <div className="space-y-3.5 text-xs">
          {/* 1) 크루 / 단체 토글 */}
          <div className="grid grid-cols-[72px_1fr] items-center gap-2">
            <label className="font-bold text-[var(--rf-text)]">
              크루/단체
            </label>
            <div className="flex items-center gap-2">
              {(
                [
                  { value: 'crew', label: '크루' },
                  { value: 'org', label: '단체' },
                ] as const
              ).map((opt) => {
                const active = crewType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCrewType(opt.value)}
                    className={`rounded-full border-[1.5px] border-[var(--rf-border)] px-4 py-1 text-xs font-bold transition-colors ${
                      active
                        ? 'bg-[var(--rf-secondary)] text-[var(--rf-text-on-dark)]'
                        : 'bg-[var(--rf-bg)] text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2) 입장코드 */}
          <div className="grid grid-cols-[72px_1fr] items-center gap-2">
            <label className="font-bold text-[var(--rf-text)]">
              입장코드
            </label>
            <input
              type="text"
              value={entryCode}
              onChange={(e) => setEntryCode(e.target.value)}
              placeholder="들어가고자 하는 크루/단체 입장코드"
              className="w-full rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--rf-text)] placeholder:text-[var(--rf-text-muted)] focus:outline-none"
              required
            />
          </div>

          {/* 3) 비밀번호 */}
          <div className="grid grid-cols-[72px_1fr] items-center gap-2">
            <label className="font-bold text-[var(--rf-text)]">
              비밀번호
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value)}
              placeholder="6자리 숫자 / 없을 시 미입력"
              className="w-full rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--rf-text)] placeholder:text-[var(--rf-text-muted)] focus:outline-none"
            />
          </div>

          {statusNotice && (
            <div className="rounded-xl border border-[var(--rf-border)] bg-[var(--rf-surface)] p-3 text-xs font-semibold text-[var(--rf-secondary)]">
              {statusNotice}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full border-[1.5px] border-[var(--rf-border)] py-2.5 text-xs font-bold text-[var(--rf-text-on-dark)] transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{ backgroundColor: 'var(--rf-secondary)' }}
        >
          {submitting ? '확인 중...' : '등반 크루 / 단체 참여하기'}
        </button>
      </form>
    </div>
  );
}
