import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { CREW_META_QUERY_KEY, useCrewMetaMap } from '../../hooks/useCrewMetaMap';
import { fetchGroups } from '../../services/communityApi';
import {
  updateCrewVerificationStatus,
  type CrewMetadata,
  type VerificationStatus,
} from '../../utils/crewMetaStorage';
import { VerifiedOrgMark } from '../common/VerifiedOrgMark';

type FilterKind = 'pending' | 'all';

const STATUS_BADGE: Record<
  VerificationStatus,
  { label: string; className: string }
> = {
  none: {
    label: '미신청',
    className: 'bg-[var(--rf-bg)] text-[var(--rf-muted)]',
  },
  pending: {
    label: '승인 대기',
    className: 'bg-amber-100 text-amber-900',
  },
  approved: {
    label: '공식 인증',
    className: 'bg-[var(--rf-accent)] text-[var(--rf-text)]',
  },
  rejected: {
    label: '거절됨',
    className: 'bg-rose-100 text-rose-800',
  },
};

export function OrgVerificationTab() {
  const queryClient = useQueryClient();
  const metaMap = useCrewMetaMap();
  const [filter, setFilter] = useState<FilterKind>('pending');

  const { data: groups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: fetchGroups,
  });

  const groupById = useMemo(
    () => new Map(groups.map((item) => [item.id, item])),
    [groups],
  );

  const requests = useMemo(() => {
    const allOrgs = Object.values(metaMap).filter(
      (meta): meta is CrewMetadata =>
        meta.crewType === 'org' &&
        meta.verificationStatus !== undefined &&
        meta.verificationStatus !== 'none',
    );

    const sorted = [...allOrgs].sort((a, b) =>
      (b.requestedAt ?? '').localeCompare(a.requestedAt ?? ''),
    );

    if (filter === 'pending') {
      return sorted.filter((item) => item.verificationStatus === 'pending');
    }
    return sorted;
  }, [filter, metaMap]);

  const pendingCount = useMemo(
    () =>
      Object.values(metaMap).filter(
        (meta) =>
          meta.crewType === 'org' && meta.verificationStatus === 'pending',
      ).length,
    [metaMap],
  );

  const allCount = useMemo(
    () =>
      Object.values(metaMap).filter(
        (meta) =>
          meta.crewType === 'org' &&
          meta.verificationStatus !== undefined &&
          meta.verificationStatus !== 'none',
      ).length,
    [metaMap],
  );

  const handleDecision = async (
    groupId: string,
    decision: 'approved' | 'rejected',
  ) => {
    const updated = updateCrewVerificationStatus(groupId, decision);
    if (!updated) {
      toast.error('단체 메타정보를 찾을 수 없습니다.');
      return;
    }

    await Promise.all([
      queryClient.invalidateQueries({ queryKey: CREW_META_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ['groups'] }),
    ]);

    if (decision === 'approved') {
      toast.success('공식 단체 인증이 승인되었습니다. 산 모양 마크가 활성화됩니다.');
    } else {
      toast.info('공식 단체 인증 신청을 거절 처리했습니다.');
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] px-4 py-3">
        <div>
          <h2 className="text-sm font-extrabold text-[var(--rf-text)]">
            단체 인증 심사
          </h2>
          <p className="text-xs text-[var(--rf-muted)]">
            승인된 단체는 메신저·커뮤니티·프로필 소속 표시 앞에 공식 산 마크가 노출됩니다.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilter('pending')}
            className={`rounded-full border-[1.5px] border-[var(--rf-border)] px-3 py-1 text-xs font-bold transition-colors ${
              filter === 'pending'
                ? 'bg-[var(--rf-secondary)] text-white'
                : 'bg-[var(--rf-bg)] text-[var(--rf-text)]'
            }`}
          >
            대기 중 ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded-full border-[1.5px] border-[var(--rf-border)] px-3 py-1 text-xs font-bold transition-colors ${
              filter === 'all'
                ? 'bg-[var(--rf-secondary)] text-white'
                : 'bg-[var(--rf-bg)] text-[var(--rf-text)]'
            }`}
          >
            전체 내역 ({allCount})
          </button>
        </div>
      </div>

      {requests.length === 0 ? (
        <div className="rounded-3xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] p-8 text-center">
          <p className="text-sm font-bold text-[var(--rf-text)]">
            {filter === 'pending'
              ? '심사 대기 중인 공식 단체 인증 요청이 없습니다.'
              : '접수된 공식 단체 인증 요청 내역이 없습니다.'}
          </p>
          <p className="mt-1 text-xs text-[var(--rf-muted)]">
            사용자가 메신저 &gt; 단체 설정에서 &quot;공식 단체 인증 신청&quot;을 체크해 등록하면 이곳에 표시됩니다.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((meta) => {
            const linkedGroup = groupById.get(meta.groupId);
            const orgTitle = meta.titleOverride ?? linkedGroup?.title ?? '이름 없는 단체';
            const status = meta.verificationStatus ?? 'pending';
            const badge = STATUS_BADGE[status];

            return (
              <article
                key={meta.groupId}
                className="rounded-3xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {status === 'approved' && <VerifiedOrgMark showLabel />}
                      <h3 className="text-base font-extrabold text-[var(--rf-text)]">
                        {orgTitle}
                      </h3>
                      <span
                        className={`rounded-full border border-[var(--rf-border)] px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs font-semibold text-[var(--rf-muted)]">
                      <span>소속: {meta.affiliation || '미입력'}</span>
                      <span>·</span>
                      <span>활동지역: {meta.activityRegion || '미입력'}</span>
                      <span>·</span>
                      <span>
                        가입조건: {meta.joinPolicy === 'approval' ? '승인제' : '자유'}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--rf-text)]">
                      <span className="font-bold">신청자:</span>{' '}
                      {meta.applicantName ?? '알 수 없음'}
                      {meta.applicantEmail ? ` (${meta.applicantEmail})` : ''}
                    </p>

                    <div className="rounded-2xl border border-[var(--rf-border)] bg-[var(--rf-bg)] px-3 py-2 text-xs text-[var(--rf-text)]">
                      <span className="font-bold">증빙 / 확인 메모: </span>
                      {meta.verificationEvidence || meta.description || '별도 메모 없음'}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => handleDecision(meta.groupId, 'approved')}
                        className="rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-accent)] px-4 py-1.5 text-xs font-extrabold text-[var(--rf-text)] transition-colors hover:bg-[var(--rf-accent-strong)]"
                      >
                        승인
                      </button>
                    )}
                    {status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => handleDecision(meta.groupId, 'rejected')}
                        className="rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-4 py-1.5 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-50"
                      >
                        거절
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
