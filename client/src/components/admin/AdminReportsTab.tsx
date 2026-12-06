import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Flag, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  adminDeleteReportedTarget,
  dismissCommunityReport,
  listCommunityReports,
  type CommunityReportItem,
  type ReportTargetType,
} from '../../services/communityService';
import { EmptyState } from '../common/EmptyState';

type ReportFilter = '전체' | ReportTargetType;

function formatReportDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 16);
  return date.toLocaleString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminReportsTab() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<ReportFilter>('전체');

  const { data: reports = [] } = useQuery({
    queryKey: ['admin-community-reports'],
    queryFn: () => listCommunityReports(),
  });

  const filteredReports = useMemo(() => {
    if (filter === '전체') return reports;
    return reports.filter((item) => item.targetType === filter);
  }, [filter, reports]);

  const postCount = useMemo(
    () => reports.filter((r) => r.targetType === '게시글').length,
    [reports],
  );
  const commentCount = useMemo(
    () => reports.filter((r) => r.targetType === '댓글').length,
    [reports],
  );

  const invalidateCommunity = async (postId: string) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-community-reports'] }),
      queryClient.invalidateQueries({ queryKey: ['community-posts'] }),
      queryClient.invalidateQueries({ queryKey: ['community-post', postId] }),
    ]);
  };

  const handleDismiss = async (item: CommunityReportItem) => {
    dismissCommunityReport({
      targetType: item.targetType,
      postId: item.postId,
      commentId: item.commentId,
      reporterId: item.reporterId,
    });
    await invalidateCommunity(item.postId);
    toast.info('신고 내역이 기각 처리되었습니다.');
  };

  const handleDeleteTarget = async (item: CommunityReportItem) => {
    const label = item.targetType === '게시글' ? '게시글' : '댓글';
    if (
      !window.confirm(
        `신고된 ${label}을(를) 영구 삭제하시겠습니까?`,
      )
    ) {
      return;
    }
    adminDeleteReportedTarget({
      targetType: item.targetType,
      postId: item.postId,
      commentId: item.commentId,
    });
    await invalidateCommunity(item.postId);
    toast.success(`신고된 ${label}이(가) 삭제되었습니다.`);
  };

  return (
    <section className="rf-card space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-1.5 text-base font-bold text-[var(--rf-text)]">
            <Flag className="h-4 w-4 text-[var(--rf-secondary)]" />
            <span>커뮤니티 신고 관리</span>
          </h2>
          <p className="mt-0.5 text-xs text-[var(--rf-text-muted)]">
            신고된 게시글 및 댓글 내용을 확인하고 기각하거나 대상을 삭제할 수 있습니다.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-[var(--rf-border)] bg-[var(--rf-bg)] p-0.5 text-xs font-semibold">
          {(
            [
              { key: '전체', label: `전체 (${reports.length})` },
              { key: '게시글', label: `게시글 (${postCount})` },
              { key: '댓글', label: `댓글 (${commentCount})` },
            ] as const
          ).map((tabItem) => (
            <button
              key={tabItem.key}
              type="button"
              onClick={() => setFilter(tabItem.key)}
              className={`rounded-full px-3 py-1 transition-colors ${
                filter === tabItem.key
                  ? 'bg-[var(--rf-secondary)] text-[var(--rf-text-on-dark)]'
                  : 'text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]'
              }`}
            >
              {tabItem.label}
            </button>
          ))}
        </div>
      </div>

      {filteredReports.length === 0 ? (
        <EmptyState
          title="처리할 신고 내역이 없습니다"
          description="커뮤니티 게시글 또는 댓글에서 신고가 접수되면 이곳에 표시됩니다."
        />
      ) : (
        <div className="space-y-3">
          {filteredReports.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-secondary)] p-4 text-[var(--rf-text-on-dark)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-[#1d201d]"
                      style={{
                        backgroundColor:
                          item.targetType === '게시글'
                            ? 'var(--rf-accent)'
                            : 'var(--rf-bg)',
                      }}
                    >
                      {item.targetType}
                    </span>
                    <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800">
                      사유: {item.reason}
                    </span>
                    <span className="text-[11px] opacity-80">
                      {formatReportDate(item.reportedAt)}
                    </span>
                  </div>

                  {item.targetType === '댓글' && (
                    <p className="truncate text-xs opacity-80">
                      원글: {item.postTitle}
                    </p>
                  )}

                  <div className="rounded-xl bg-black/25 p-3 text-xs whitespace-pre-line">
                    {item.targetContent}
                  </div>

                  <div className="flex flex-wrap gap-3 text-[11px] opacity-85">
                    <span>작성자: {item.authorName}</span>
                    <span>·</span>
                    <span>신고자: {item.reporterName}</span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <Link
                    to={`/community/${item.postId}`}
                    className="inline-flex items-center gap-1 rounded-full bg-[var(--rf-bg)] px-3 py-1.5 text-xs font-bold text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>게시글 이동</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleDismiss(item)}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-[#1d201d]"
                    style={{ backgroundColor: 'var(--rf-accent)' }}
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>신고 기각</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteTarget(item)}
                    className="inline-flex items-center gap-1 rounded-full bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>대상 삭제</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
