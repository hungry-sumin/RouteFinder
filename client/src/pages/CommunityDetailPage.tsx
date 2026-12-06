import { useMemo, useRef, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  Edit3,
  Heart,
  Lock,
  MessageSquare,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { TagMessageText } from '../components/chat/TagMessageText';
import { VerifiedOrgMark } from '../components/common/VerifiedOrgMark';
import { useAuth } from '../contexts/AuthContext';
import { useCrewMetaMap } from '../hooks/useCrewMetaMap';
import { useSpots } from '../hooks/useSpots';
import { fetchGroups, fetchMyJoinedGroupIds } from '../services/communityApi';
import {
  getClimbingBadgeSummary,
  getUserProfileExtras,
} from '../services/userProfileService';
import {
  isAffiliationOfficiallyVerified,
  isGroupOfficiallyVerified,
  isOrganizationGroup,
} from '../utils/crewMetaStorage';
import {
  REPORT_REASONS,
  addCommunityComment,
  canViewPost,
  deleteCommunityComment,
  deleteCommunityPost,
  getCommunityPostById,
  reportCommunityComment,
  reportCommunityPost,
  toggleCommunityCommentLike,
  toggleCommunityPostLike,
  updateCommunityComment,
} from '../services/communityService';
import { extractHashtags } from '../utils/tagParser';

function formatKoreanTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso.slice(0, 16);
  }
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hours = date.getHours();
  const ampm = hours >= 12 ? '오후' : '오전';
  const hh12 = String(hours % 12 || 12).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${yyyy}/${mm}/${dd} ${ampm}${hh12}:${min}`;
}

export function CommunityDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { spots } = useSpots();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const commentInputRef = useRef<HTMLInputElement | null>(null);

  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<{ id: string; authorName: string } | null>(
    null,
  );
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState('');

  const [reportTarget, setReportTarget] = useState<
    | { kind: 'post'; id: string }
    | { kind: 'comment'; id: string }
    | null
  >(null);
  const [selectedReason, setSelectedReason] = useState<string>(REPORT_REASONS[0]);

  const { data: post = null } = useQuery({
    queryKey: ['community-post', id],
    enabled: Boolean(id),
    queryFn: () => getCommunityPostById(id!),
  });

  const { data: groups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: fetchGroups,
    enabled: Boolean(user),
  });
  const metaMap = useCrewMetaMap();

  const { data: joinedIds = [] } = useQuery({
    queryKey: ['my-joined-groups', user?.id],
    queryFn: () => fetchMyJoinedGroupIds(user!.id),
    enabled: Boolean(user),
  });

  const joinedSet = useMemo(() => {
    const set = new Set(joinedIds);
    if (user) {
      groups.forEach((g) => {
        if (g.createdBy === user.id) set.add(g.id);
      });
    }
    return set;
  }, [joinedIds, groups, user]);

  const myOrganizations = useMemo(() => {
    if (!user) return [];
    return groups.filter(
      (g) => joinedSet.has(g.id) && isOrganizationGroup(g, metaMap),
    );
  }, [groups, joinedSet, metaMap, user]);

  const myOrgIdSet = useMemo(
    () => new Set(myOrganizations.map((org) => org.id)),
    [myOrganizations],
  );

  const resolveAuthorAffiliation = (
    authorId: string,
    storedAffiliation?: string,
    targetGroupIds?: string[],
  ): { label: string; isVerified: boolean } => {
    if (user && authorId === user.id && myOrganizations.length > 0) {
      const org = myOrganizations[0];
      const orgName = metaMap[org.id]?.titleOverride ?? org.title;
      return {
        label: `<${orgName}>`,
        isVerified: isGroupOfficiallyVerified(org.id, metaMap),
      };
    }

    const storedProfile = getUserProfileExtras(authorId);
    if (storedProfile?.organizations && storedProfile.organizations.length > 0) {
      const firstOrg = storedProfile.organizations[0];
      return {
        label: `<${firstOrg.name}>`,
        isVerified:
          firstOrg.isVerified || isGroupOfficiallyVerified(firstOrg.id, metaMap),
      };
    }

    if (storedProfile?.affiliationLabel) {
      return {
        label: storedProfile.affiliationLabel,
        isVerified: isAffiliationOfficiallyVerified(
          storedProfile.affiliationLabel,
          groups,
          metaMap,
          targetGroupIds,
        ),
      };
    }

    const matchedGroupOrg = groups.find(
      (g) =>
        isOrganizationGroup(g, metaMap) &&
        (g.createdBy === authorId ||
          Boolean(metaMap[g.id]?.approvedUserIds?.includes(authorId))),
    );
    if (matchedGroupOrg) {
      const orgName =
        metaMap[matchedGroupOrg.id]?.titleOverride ?? matchedGroupOrg.title;
      return {
        label: `<${orgName}>`,
        isVerified: isGroupOfficiallyVerified(matchedGroupOrg.id, metaMap),
      };
    }

    if (storedAffiliation && storedAffiliation !== '<루트파인더>') {
      return {
        label: storedAffiliation,
        isVerified: isAffiliationOfficiallyVerified(
          storedAffiliation,
          groups,
          metaMap,
          targetGroupIds,
        ),
      };
    }

    return {
      label: storedAffiliation ?? '<루트파인더>',
      isVerified: false,
    };
  };

  const refreshQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['community-post', id] }),
      queryClient.invalidateQueries({ queryKey: ['community-posts'] }),
    ]);
  };

  const navigateToSpotTag = (tagName: string) => {
    const normalized = tagName.replace(/\s+/g, '').toLowerCase();
    const matched = spots.find(
      (s) => s.name.replace(/\s+/g, '').toLowerCase() === normalized,
    );
    if (matched) {
      navigate(`/spots/${matched.id}`);
    } else {
      navigate('/spots');
    }
  };

  // Header shell reused for both blocked & allowed views (top title bar is rendered by AppLayout)
  const renderHeader = () => (
    <div className="flex items-center justify-between">
      <Link
        to="/community"
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rf-border)] bg-[var(--rf-surface)] px-4 py-1.5 text-xs font-semibold text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>목록으로</span>
      </Link>
    </div>
  );

  if (!post) {
    return (
      <div className="space-y-4">
        {renderHeader()}
        <div className="rf-card p-8 text-center">
          <p className="text-base font-bold text-[var(--rf-text)]">
            게시글을 찾을 수 없습니다
          </p>
          <p className="mt-1.5 text-xs text-[var(--rf-text-muted)]">
            삭제되었거나 존재하지 않는 게시글입니다.
          </p>
        </div>
      </div>
    );
  }

  if (!canViewPost(post, user?.id ?? null, myOrgIdSet)) {
    return (
      <div className="space-y-4">
        {renderHeader()}
        <div className="rf-card flex flex-col items-center p-8 text-center">
          <div
            className="mb-3 flex h-12 w-12 items-center justify-center rounded-full"
            style={{
              backgroundColor: 'var(--rf-accent-soft)',
              color: 'var(--rf-secondary)',
            }}
          >
            <Lock className="h-5 w-5" />
          </div>
          <p className="text-base font-bold text-[var(--rf-text)]">
            열람 권한이 없는 비공개 게시글입니다
          </p>
          <p className="mt-1.5 text-xs text-[var(--rf-text-muted)]">
            이 게시글은 &apos;{post.visibility}&apos; 범위로 설정되어 있어 해당
            단체에 참여한 로그인 회원만 확인할 수 있습니다.
          </p>
          {!user && (
            <Link
              to="/login"
              className="mt-4 rounded-full px-5 py-2 text-xs font-bold text-[#1d201d]"
              style={{ backgroundColor: 'var(--rf-accent)' }}
            >
              로그인하기
            </Link>
          )}
        </div>
      </div>
    );
  }

  const isAuthor = Boolean(user && post.authorId === user.id);
  const isPostLiked = Boolean(user && post.likedUserIds.includes(user.id));
  const hasReportedPost = Boolean(
    user && post.reportedByUserIds.includes(user.id),
  );
  const hashtagsInPost = extractHashtags(post.content);

  const rootComments = post.comments.filter((c) => c.parentId === null);
  const repliesByParent = new Map<string, typeof post.comments>();
  for (const c of post.comments) {
    if (!c.parentId) continue;
    const list = repliesByParent.get(c.parentId) ?? [];
    list.push(c);
    repliesByParent.set(c.parentId, list);
  }

  const handleTogglePostLike = async () => {
    if (!user) {
      toast.info('로그인 후 좋아요를 누를 수 있습니다.');
      navigate('/login');
      return;
    }
    toggleCommunityPostLike(post.id, user.id);
    await refreshQueries();
  };

  const handleFocusCommentInput = () => {
    if (!user) {
      toast.info('로그인 후 댓글을 작성할 수 있습니다.');
      navigate('/login');
      return;
    }
    commentInputRef.current?.focus();
  };

  const handleOpenPostReport = () => {
    if (!user) {
      toast.info('로그인 후 신고할 수 있습니다.');
      navigate('/login');
      return;
    }
    if (hasReportedPost) {
      toast.info('이미 신고한 게시글입니다.');
      return;
    }
    setSelectedReason(REPORT_REASONS[0]);
    setReportTarget({ kind: 'post', id: post.id });
  };

  const handleOpenCommentReport = (commentId: string, alreadyReported: boolean) => {
    if (!user) {
      toast.info('로그인 후 신고할 수 있습니다.');
      navigate('/login');
      return;
    }
    if (alreadyReported) {
      toast.info('이미 신고한 댓글입니다.');
      return;
    }
    setSelectedReason(REPORT_REASONS[0]);
    setReportTarget({ kind: 'comment', id: commentId });
  };

  const handleSubmitReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !reportTarget) return;

    if (reportTarget.kind === 'post') {
      const { alreadyReported } = reportCommunityPost(
        reportTarget.id,
        user.id,
        selectedReason,
        user.name,
      );
      toast.info(
        alreadyReported
          ? '이미 신고한 게시글입니다.'
          : '게시글 신고가 접수되었습니다.',
      );
    } else {
      const { alreadyReported } = reportCommunityComment(
        post.id,
        reportTarget.id,
        user.id,
        selectedReason,
        user.name,
      );
      toast.info(
        alreadyReported
          ? '이미 신고한 댓글입니다.'
          : '댓글 신고가 접수되었습니다.',
      );
    }

    setReportTarget(null);
    await refreshQueries();
  };

  const handleDeletePost = async () => {
    if (!user) return;
    if (!window.confirm('이 게시글을 삭제하시겠습니까?')) return;
    deleteCommunityPost(post.id, user.id);
    await queryClient.invalidateQueries({ queryKey: ['community-posts'] });
    toast.info('게시글이 삭제되었습니다.');
    navigate('/community');
  };

  const handleSubmitComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!commentText.trim()) return;

    const primaryAffiliation = myOrganizations[0]
      ? `<${metaMap[myOrganizations[0].id]?.titleOverride ?? myOrganizations[0].title}>`
      : getUserProfileExtras(user.id)?.affiliationLabel;

    addCommunityComment(post.id, {
      parentId: replyTo?.id ?? null,
      authorId: user.id,
      authorName: user.name,
      authorAvatar: user.avatar,
      authorAffiliation: primaryAffiliation,
      content: commentText,
    });
    setCommentText('');
    setReplyTo(null);
    await refreshQueries();
  };

  const handleToggleCommentLike = async (commentId: string) => {
    if (!user) {
      toast.info('로그인 후 좋아요를 누를 수 있습니다.');
      navigate('/login');
      return;
    }
    toggleCommunityCommentLike(post.id, commentId, user.id);
    await refreshQueries();
  };

  const handleSaveCommentEdit = async (e: FormEvent, commentId: string) => {
    e.preventDefault();
    if (!user || !editingCommentText.trim()) return;
    updateCommunityComment(post.id, commentId, user.id, editingCommentText);
    setEditingCommentId(null);
    setEditingCommentText('');
    await refreshQueries();
    toast.success('댓글이 수정되었습니다.');
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!user) return;
    if (!window.confirm('댓글을 삭제하시겠습니까?')) return;
    deleteCommunityComment(post.id, commentId, user.id);
    await refreshQueries();
  };

  const textSizeClass =
    post.formatting.fontSize === 'sm'
      ? 'text-xs'
      : post.formatting.fontSize === 'lg'
        ? 'text-base'
        : 'text-sm';
  const alignClass =
    post.formatting.align === 'center'
      ? 'text-center'
      : post.formatting.align === 'right'
        ? 'text-right'
        : 'text-left';

  const renderCommentBubble = (
    cmt: (typeof post.comments)[number],
    isReply: boolean,
  ) => {
    const isCommentAuthor = Boolean(user && cmt.authorId === user.id);
    const canDelete = isCommentAuthor || isAuthor;
    const likes = cmt.likedUserIds ?? [];
    const isCmtLiked = Boolean(user && likes.includes(user.id));
    const hasReportedCmt = Boolean(
      user && cmt.reportedByUserIds.includes(user.id),
    );
    const isEditingThis = editingCommentId === cmt.id;

    return (
      <div
        key={cmt.id}
        className={`flex items-start gap-2.5 ${isReply ? 'pl-6 sm:pl-10' : ''}`}
      >
        {isReply && (
          <span className="mt-2.5 text-lg font-extrabold leading-none text-[var(--rf-border)]">
            ㄴ
          </span>
        )}

        {/* Left Profile Info */}
        <div className="flex w-28 shrink-0 items-center gap-2 sm:w-36">
          <Link
            to={`/users/${cmt.authorId}`}
            title={`${cmt.authorName} 프로필 보기`}
            className="shrink-0 rounded-full transition-transform hover:scale-105"
          >
            {cmt.authorAvatar ? (
              <img
                src={cmt.authorAvatar}
                alt={cmt.authorName}
                className="h-9 w-9 shrink-0 rounded-full border border-[var(--rf-border)] object-cover hover:ring-2 hover:ring-[var(--rf-accent)]"
              />
            ) : (
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--rf-border)] text-[#1d201d] hover:ring-2 hover:ring-[var(--rf-accent)]"
                style={{ backgroundColor: 'var(--rf-accent)' }}
              >
                <UserIcon className="h-4 w-4" />
              </div>
            )}
          </Link>

          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-[var(--rf-text)]">
              {cmt.authorName}
            </p>
            <p className="truncate text-[10px] font-semibold text-[var(--rf-text-muted)]">
              {getClimbingBadgeSummary(
                cmt.authorId,
                cmt.authorTier ?? '빌레이 미설정',
              )}
            </p>
            {(() => {
              const aff = resolveAuthorAffiliation(
                cmt.authorId,
                cmt.authorAffiliation,
              );
              return (
                <p className="inline-flex items-center gap-1 truncate text-[10px] text-[var(--rf-text-muted)]">
                  {aff.isVerified && <VerifiedOrgMark size="xs" />}
                  <span className="truncate">{aff.label}</span>
                </p>
              );
            })()}
          </div>
        </div>

        {/* Right Charcoal-Bordered Speech Bubble */}
        <div className="flex flex-1 flex-col gap-1">
          <div className="flex items-center justify-between gap-2 rounded-2xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-4 py-2.5 text-xs">
            {isEditingThis ? (
              <form
                onSubmit={(e) => void handleSaveCommentEdit(e, cmt.id)}
                className="flex flex-1 items-center gap-2"
              >
                <input
                  type="text"
                  value={editingCommentText}
                  onChange={(e) => setEditingCommentText(e.target.value)}
                  className="flex-1 rounded-lg border border-[var(--rf-border)] bg-white px-2.5 py-1 text-xs"
                  required
                />
                <button
                  type="submit"
                  className="rounded-full px-2.5 py-1 text-[11px] font-bold text-white"
                  style={{ backgroundColor: 'var(--rf-secondary)' }}
                >
                  저장
                </button>
                <button
                  type="button"
                  onClick={() => setEditingCommentId(null)}
                  className="text-[11px] text-[var(--rf-text-muted)]"
                >
                  취소
                </button>
              </form>
            ) : (
              <p className="flex-1 whitespace-pre-line font-medium text-[var(--rf-text)]">
                {cmt.content}
              </p>
            )}

            <div className="flex shrink-0 items-center gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => void handleToggleCommentLike(cmt.id)}
                className={`inline-flex items-center gap-0.5 font-bold ${
                  isCmtLiked ? 'text-rose-700' : 'text-[var(--rf-secondary)]'
                }`}
                aria-label="댓글 좋아요"
              >
                <Heart
                  className={`h-4 w-4 ${isCmtLiked ? 'fill-current' : 'fill-[var(--rf-secondary)]/30'}`}
                />
                {likes.length > 0 && <span>{likes.length}</span>}
              </button>

              {!isReply && (
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      navigate('/login');
                      return;
                    }
                    setReplyTo({ id: cmt.id, authorName: cmt.authorName });
                    commentInputRef.current?.focus();
                  }}
                  className="inline-flex items-center gap-1 rounded bg-[var(--rf-header-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--rf-text-on-dark)] hover:opacity-90"
                >
                  답글
                </button>
              )}

              {!isCommentAuthor && (
                <button
                  type="button"
                  onClick={() =>
                    handleOpenCommentReport(cmt.id, hasReportedCmt)
                  }
                  className={`text-xs font-bold ${
                    hasReportedCmt
                      ? 'text-[var(--rf-text-muted)] opacity-50'
                      : 'text-rose-700 hover:opacity-80'
                  }`}
                  title={hasReportedCmt ? '신고 완료' : '댓글 신고하기'}
                  aria-label="댓글 신고하기"
                >
                  ▲
                </button>
              )}
            </div>
          </div>

          {(isCommentAuthor || canDelete) && !isEditingThis && (
            <div className="flex justify-end gap-2 pr-2 text-[10px] font-semibold text-[var(--rf-text-muted)]">
              {isCommentAuthor && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCommentId(cmt.id);
                    setEditingCommentText(cmt.content);
                  }}
                  className="hover:underline"
                >
                  수정
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => void handleDeleteComment(cmt.id)}
                  className="text-rose-700 hover:underline"
                >
                  삭제
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {renderHeader()}

      {/* Post Wrapper Card (Top Info Box + Body Box) */}
      <div className="overflow-hidden rounded-2xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)]">
        {/* Top Info Box */}
        <div className="flex flex-col gap-3 border-b-[1.5px] border-[var(--rf-border)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5">
              <Link
                to={`/users/${post.authorId}`}
                title={`${post.authorName} 프로필 보기`}
                className="shrink-0 rounded-full transition-transform hover:scale-105"
              >
                {post.authorAvatar ? (
                  <img
                    src={post.authorAvatar}
                    alt={post.authorName}
                    className="h-10 w-10 rounded-full border border-[var(--rf-border)] object-cover hover:ring-2 hover:ring-[var(--rf-accent)]"
                  />
                ) : (
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--rf-border)] text-[#1d201d] hover:ring-2 hover:ring-[var(--rf-accent)]"
                    style={{ backgroundColor: 'var(--rf-accent)' }}
                  >
                    <UserIcon className="h-5 w-5" />
                  </div>
                )}
              </Link>
              <div className="leading-tight">
                <p className="text-xs font-bold text-[var(--rf-text)]">
                  {post.authorName}
                </p>
                <p className="text-[10px] font-semibold text-[var(--rf-text-muted)]">
                  {getClimbingBadgeSummary(
                    post.authorId,
                    post.authorTier ?? '빌레이 미설정',
                  )}
                </p>
                {(() => {
                  const aff = resolveAuthorAffiliation(
                    post.authorId,
                    post.authorAffiliation,
                    post.targetGroupIds,
                  );
                  return (
                    <p className="inline-flex items-center gap-1 text-[10px] text-[var(--rf-text-muted)]">
                      {aff.isVerified && <VerifiedOrgMark size="xs" />}
                      <span>{aff.label}</span>
                    </p>
                  );
                })()}
              </div>
            </div>

            <div className="hidden h-9 w-[1.5px] bg-[var(--rf-border)] sm:block" />

            <h2 className="text-base font-bold text-[var(--rf-text)] sm:text-lg">
              {post.title}
            </h2>
          </div>

          <span className="shrink-0 text-xs font-semibold text-[var(--rf-text-muted)]">
            (작성시간){formatKoreanTimestamp(post.createdAt)}
          </span>
        </div>

        {/* Post Body Box */}
        <div className="space-y-4 p-5">
          <div
            className={`whitespace-pre-line leading-relaxed text-[var(--rf-text)] ${textSizeClass} ${alignClass} ${
              post.formatting.bold ? 'font-bold' : 'font-medium'
            } ${post.formatting.italic ? 'italic' : ''} ${
              post.formatting.underline ? 'underline' : ''
            }`}
          >
            <TagMessageText
              content={post.content}
              spots={spots}
              onSelectSpot={(spot) => navigate(`/spots/${spot.id}`)}
            />
          </div>

          {post.imageDataUrl && (
            <img
              src={post.imageDataUrl}
              alt={post.title}
              className="max-h-80 rounded-xl border border-[var(--rf-border)] object-contain"
            />
          )}

          {/* Bottom Spot Tag Capsules (#숨은암장 등) */}
          {hashtagsInPost.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {hashtagsInPost.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => navigateToSpotTag(tag)}
                  className="rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-4 py-1 text-xs font-bold text-[var(--rf-text)] transition-colors hover:bg-[var(--rf-accent)]"
                >
                  #{tag}
                </button>
              ))}
              <span className="text-[11px] font-medium text-[var(--rf-text-muted)]">
                클릭하면 암장 아카이브 상세 정보로 이동합니다
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Reaction Bar & Author Management */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          {isAuthor && (
            <>
              <Link
                to={`/community/new?edit=${post.id}`}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--rf-border)] bg-[var(--rf-surface)] px-3 py-1 text-xs font-semibold text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>수정</span>
              </Link>
              <button
                type="button"
                onClick={() => void handleDeletePost()}
                className="inline-flex items-center gap-1 rounded-full bg-rose-700 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-800"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>삭제</span>
              </button>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
          <button
            type="button"
            onClick={() => void handleTogglePostLike()}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition-colors ${
              isPostLiked
                ? 'bg-[var(--rf-accent)] text-[#1d201d]'
                : 'text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]'
            }`}
          >
            <Heart
              className={`h-4 w-4 ${isPostLiked ? 'fill-rose-700 text-rose-700' : 'fill-[var(--rf-header-bg)]'}`}
            />
            <span>좋아요 ({post.likedUserIds.length})</span>
          </button>

          <button
            type="button"
            onClick={handleFocusCommentInput}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--rf-header-bg)] px-3 py-1 text-[var(--rf-text-on-dark)] hover:opacity-90"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>댓글쓰기 ({post.comments.length})</span>
          </button>

          {!isAuthor && (
            <button
              type="button"
              onClick={handleOpenPostReport}
              disabled={hasReportedPost}
              className="inline-flex items-center gap-1 text-rose-700 hover:underline disabled:opacity-50"
            >
              <span>▲ {hasReportedPost ? '신고됨' : '신고하기'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Comments & Nested Replies (ㄴ) Section */}
      <section className="space-y-3 pt-1">
        {rootComments.length === 0 ? (
          <p className="py-4 text-center text-xs text-[var(--rf-text-muted)]">
            아직 등록된 댓글이 없습니다. 첫 댓글을 남겨보세요.
          </p>
        ) : (
          <div className="space-y-2.5">
            {rootComments.map((cmt) => (
              <div key={cmt.id} className="space-y-2">
                {renderCommentBubble(cmt, false)}
                {(repliesByParent.get(cmt.id) ?? []).map((reply) =>
                  renderCommentBubble(reply, true),
                )}
              </div>
            ))}
          </div>
        )}

        {/* Bottom Comment / Reply Input */}
        <div className="pt-2">
          {replyTo && (
            <div className="mb-1.5 flex items-center justify-between rounded-full border border-[var(--rf-border)] bg-[var(--rf-accent-soft)] px-3.5 py-1 text-[11px] font-semibold text-[var(--rf-text)]">
              <span>@{replyTo.authorName}님에게 답글 작성 중</span>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                className="rounded-full p-0.5 hover:bg-black/10"
                aria-label="답글 취소"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {user ? (
            <form onSubmit={handleSubmitComment} className="flex gap-2">
              <input
                ref={commentInputRef}
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={
                  replyTo
                    ? '대댓글 내용을 입력하세요'
                    : '댓글을 입력하세요'
                }
                className="flex-1 rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface-elevated)] px-4 py-2 text-xs text-[var(--rf-text)] focus:outline-none"
                required
              />
              <button
                type="submit"
                className="rounded-full border border-[var(--rf-border)] px-5 py-2 text-xs font-bold text-[var(--rf-text-on-dark)] hover:opacity-90"
                style={{ backgroundColor: 'var(--rf-secondary)' }}
              >
                {replyTo ? '답글 등록' : '댓글 등록'}
              </button>
            </form>
          ) : (
            <div className="flex items-center justify-between rounded-full border border-[var(--rf-border-subtle)] bg-[var(--rf-surface)] px-4 py-2 text-xs text-[var(--rf-text-muted)]">
              <span>댓글을 작성하려면 이메일 로그인이 필요합니다.</span>
              <Link
                to="/login"
                className="rounded-full px-3 py-1 font-bold text-[#1d201d]"
                style={{ backgroundColor: 'var(--rf-accent)' }}
              >
                로그인
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Report Reason Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="rf-panel w-full max-w-sm">
            <div className="rf-panel-header flex items-center justify-between px-5 py-3">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold">
                <AlertTriangle className="h-4 w-4 text-[var(--rf-accent)]" />
                <span>신고 사유 선택</span>
              </span>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="rounded-lg p-1 hover:bg-white/10"
                aria-label="닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitReport} className="space-y-3 p-5 text-xs">
              <div className="space-y-2">
                {REPORT_REASONS.map((reason) => (
                  <label
                    key={reason}
                    className="flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 font-medium text-[var(--rf-text)]"
                  >
                    <input
                      type="radio"
                      name="report-reason"
                      checked={selectedReason === reason}
                      onChange={() => setSelectedReason(reason)}
                    />
                    <span>{reason}</span>
                  </label>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReportTarget(null)}
                  className="rounded-full border border-[var(--rf-border-subtle)] px-4 py-1.5 font-semibold"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-rose-700 px-4 py-1.5 font-bold text-white hover:bg-rose-800"
                >
                  신고 접수
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
