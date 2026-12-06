import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  Heart,
  Lock,
  MessageSquareText,
  PenSquare,
  Search,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { EmptyState } from '../components/common/EmptyState';
import { VerifiedOrgMark } from '../components/common/VerifiedOrgMark';
import { useAuth } from '../contexts/AuthContext';
import { useMessenger } from '../contexts/MessengerContext';
import { useCrewMetaMap } from '../hooks/useCrewMetaMap';
import { fetchGroups, fetchMyJoinedGroupIds } from '../services/communityApi';
import {
  isAffiliationOfficiallyVerified,
  isGroupOfficiallyVerified,
  isOrganizationGroup,
} from '../utils/crewMetaStorage';
import {
  COMMUNITY_FILTER_TABS,
  canViewPost,
  getShortCategoryLabel,
  isPopularPost,
  listCommunityPosts,
  matchesCommunityFilter,
  type CommunityFilterTab,
} from '../services/communityService';

const PAGE_SIZE = 7;

export function CommunityPage() {
  const { user } = useAuth();
  const { setView: setMessengerView } = useMessenger();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [filterTab, setFilterTab] = useState<CommunityFilterTab>(() => {
    const param = searchParams.get('category');
    return COMMUNITY_FILTER_TABS.includes(param as CommunityFilterTab)
      ? (param as CommunityFilterTab)
      : '전체';
  });
  const [selectedOrgId, setSelectedOrgId] = useState<string>(
    () => searchParams.get('orgId') || 'all',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(0);

  useEffect(() => {
    const categoryParam = searchParams.get('category');
    const orgIdParam = searchParams.get('orgId');
    if (
      categoryParam &&
      COMMUNITY_FILTER_TABS.includes(categoryParam as CommunityFilterTab)
    ) {
      setFilterTab(categoryParam as CommunityFilterTab);
      setCurrentPage(0);
    }
    if (orgIdParam) {
      setSelectedOrgId(orgIdParam);
      setCurrentPage(0);
    }
  }, [searchParams]);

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
    const next = new Set(joinedIds);
    if (user) {
      groups.forEach((g) => {
        if (g.createdBy === user.id) next.add(g.id);
      });
    }
    return next;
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

  const { data: allPosts = [] } = useQuery({
    queryKey: ['community-posts'],
    queryFn: () => listCommunityPosts(),
  });

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const visiblePosts = allPosts.filter((post) => {
      if (!canViewPost(post, user?.id ?? null, myOrgIdSet)) return false;
      if (!matchesCommunityFilter(post, filterTab, selectedOrgId)) return false;
      if (q) {
        const hay = `${post.title} ${post.content} ${post.authorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // Promote popular posts to the top while keeping latest-first order
    const popular = visiblePosts.filter(isPopularPost);
    const regular = visiblePosts.filter((p) => !isPopularPost(p));
    return [...popular, ...regular];
  }, [allPosts, user?.id, myOrgIdSet, filterTab, selectedOrgId, searchQuery]);

  const hiddenRestrictedCount = useMemo(
    () =>
      allPosts.filter((p) => !canViewPost(p, user?.id ?? null, myOrgIdSet))
        .length,
    [allPosts, user?.id, myOrgIdSet],
  );

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages - 1);
  const pagedPosts = filteredPosts.slice(
    safePage * PAGE_SIZE,
    (safePage + 1) * PAGE_SIZE,
  );

  const handleSelectFilterTab = (nextTab: CommunityFilterTab) => {
    setFilterTab(nextTab);
    setCurrentPage(0);
    if (nextTab === '단체') {
      const nextParams: Record<string, string> = { category: '단체' };
      if (selectedOrgId !== 'all') nextParams.orgId = selectedOrgId;
      setSearchParams(nextParams, { replace: true });
    } else {
      setSelectedOrgId('all');
      setSearchParams({}, { replace: true });
    }
  };

  const handleSelectOrgFilter = (orgId: string) => {
    setSelectedOrgId(orgId);
    setCurrentPage(0);
    if (orgId === 'all') {
      setSearchParams({ category: '단체' }, { replace: true });
    } else {
      setSearchParams({ category: '단체', orgId }, { replace: true });
    }
  };

  const handleWriteClick = () => {
    if (!user) {
      toast.info('로그인 후 게시글을 작성할 수 있습니다.');
      navigate('/login');
      return;
    }
    if (filterTab === '단체' && selectedOrgId !== 'all') {
      navigate(`/community/new?orgId=${encodeURIComponent(selectedOrgId)}`);
      return;
    }
    navigate('/community/new');
  };

  return (
    <div className="space-y-4">
      {/* Top Guide Banner (Opens Modal) */}
      <button
        type="button"
        onClick={() => setGuideModalOpen(true)}
        className="flex w-full items-center justify-between rounded-full border-[1.5px] border-[var(--rf-border)] px-5 py-2.5 text-left text-xs font-semibold transition-opacity hover:opacity-95"
        style={{
          backgroundColor: 'var(--rf-secondary)',
          color: 'var(--rf-text-on-dark)',
        }}
      >
        <span className="inline-flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[var(--rf-accent)]" />
          <span>#커뮤니티 이용 가이드</span>
        </span>
        <span className="text-[11px] text-[var(--rf-accent)]">안내 보기 →</span>
      </button>

      {/* Filter Bar (구분 + 5 Sage Buttons) */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] p-1.5 sm:rounded-full">
        <span
          className="rounded-full px-4 py-1.5 text-xs font-bold"
          style={{
            backgroundColor: 'var(--rf-header-bg)',
            color: 'var(--rf-text-on-dark)',
          }}
        >
          구분
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {COMMUNITY_FILTER_TABS.map((tab) => {
            const active = filterTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => handleSelectFilterTab(tab)}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-all ${
                  active
                    ? 'border border-[var(--rf-border)] bg-[var(--rf-secondary)] text-[var(--rf-text-on-dark)] shadow-sm'
                    : 'border border-transparent bg-[var(--rf-accent)] text-[#1d201d] hover:bg-[var(--rf-accent-hover)]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Organization Filter Capsules when '단체' Tab Active */}
      {filterTab === '단체' && (
        <div className="rounded-2xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] p-3">
          {!user || myOrganizations.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <p className="font-semibold text-[var(--rf-text-muted)]">
                소속된 단체가 없습니다. 등반 메신저에서 단체를 등록하거나 참여하면 단체 전용 게시판을 이용할 수 있습니다.
              </p>
              {user && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMessengerView('settings')}
                    className="rounded-full border border-[var(--rf-border)] bg-[var(--rf-accent)] px-3 py-1 text-[11px] font-bold text-[#1d201d]"
                  >
                    단체 등록
                  </button>
                  <button
                    type="button"
                    onClick={() => setMessengerView('join')}
                    className="rounded-full border border-[var(--rf-border)] bg-[var(--rf-bg)] px-3 py-1 text-[11px] font-bold text-[var(--rf-text)]"
                  >
                    단체 참여
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-bold text-[var(--rf-text)]">
                내 소속 단체:
              </span>
              <button
                type="button"
                onClick={() => handleSelectOrgFilter('all')}
                className={`rounded-full border border-[var(--rf-border)] px-3 py-1 text-xs font-bold transition-colors ${
                  selectedOrgId === 'all'
                    ? 'bg-[var(--rf-secondary)] text-[var(--rf-text-on-dark)]'
                    : 'bg-[var(--rf-bg)] text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]'
                }`}
              >
                내 소속 단체 전체
              </button>
              {myOrganizations.map((org) => {
                const orgName = metaMap[org.id]?.titleOverride ?? org.title;
                const verified = isGroupOfficiallyVerified(org.id, metaMap);
                const active = selectedOrgId === org.id;
                return (
                  <button
                    key={org.id}
                    type="button"
                    onClick={() => handleSelectOrgFilter(org.id)}
                    className={`inline-flex items-center gap-1 rounded-full border border-[var(--rf-border)] px-3 py-1 text-xs font-bold transition-colors ${
                      active
                        ? 'bg-[var(--rf-secondary)] text-[var(--rf-text-on-dark)]'
                        : 'bg-[var(--rf-bg)] text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]'
                    }`}
                  >
                    {verified && <VerifiedOrgMark size="xs" />}
                    <span>{orgName}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Search + Write Button Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-[var(--rf-text-muted)]">
          <span>게시글 {filteredPosts.length}건</span>
          {hiddenRestrictedCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--rf-border-subtle)] bg-[var(--rf-surface)] px-2.5 py-0.5 text-[11px]">
              <Lock className="h-3 w-3" />
              <span>단체 공개글 {hiddenRestrictedCount}건 제한됨</span>
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
          <div className="flex w-full items-center gap-1.5 rounded-full border border-[var(--rf-border)] bg-[var(--rf-surface-elevated)] px-3.5 py-1.5 sm:w-64">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(0);
              }}
              placeholder="제목, 본문으로 검색..."
              className="w-full bg-transparent text-xs text-[var(--rf-text)] focus:outline-none"
            />
            <Search className="h-3.5 w-3.5 shrink-0 text-[var(--rf-text-muted)]" />
          </div>

          <button
            type="button"
            onClick={handleWriteClick}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rf-border)] px-4 py-1.5 text-xs font-bold text-[#1d201d] transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--rf-accent)' }}
          >
            <PenSquare className="h-3.5 w-3.5" />
            <span>글쓰기</span>
          </button>
        </div>
      </div>

      {/* Horizontal Post List */}
      {pagedPosts.length === 0 ? (
        <EmptyState
          title="표시할 게시글이 없습니다"
          description="다른 구분 필터를 선택하거나 첫 번째 게시글을 작성해 보세요."
          action={
            <button
              type="button"
              onClick={handleWriteClick}
              className="rounded-full px-4 py-2 text-xs font-bold text-[#1d201d]"
              style={{ backgroundColor: 'var(--rf-accent)' }}
            >
              글쓰기
            </button>
          }
        />
      ) : (
        <div className="space-y-2">
          {pagedPosts.map((post) => {
            const popular = isPopularPost(post);
            const leftLabel = popular
              ? '인기글'
              : getShortCategoryLabel(post.category);

            return (
              <article
                key={post.id}
                onClick={() => navigate(`/community/${post.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/community/${post.id}`);
                  }
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-full border-[1.5px] px-3 py-1.5 transition-transform hover:translate-y-[-1px]"
                style={{
                  backgroundColor: popular
                    ? '#5e6b5e'
                    : 'var(--rf-secondary)',
                  borderColor: 'var(--rf-border)',
                  color: 'var(--rf-text-on-dark)',
                }}
              >
                {/* Left Category / Popular Label */}
                <span className="w-12 shrink-0 text-center text-xs font-bold">
                  {leftLabel}
                </span>

                {/* Clickable Author Circular Avatar */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/users/${post.authorId}`);
                  }}
                  title={`${post.authorName} 프로필 보기`}
                  className="shrink-0 rounded-full transition-transform hover:scale-105"
                  aria-label={`${post.authorName} 프로필 보기`}
                >
                  {post.authorAvatar ? (
                    <img
                      src={post.authorAvatar}
                      alt={post.authorName}
                      className="h-7 w-7 rounded-full border border-[var(--rf-border)] object-cover hover:ring-2 hover:ring-[var(--rf-accent)]"
                    />
                  ) : (
                    <div
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--rf-border)] text-[#1d201d] hover:ring-2 hover:ring-[var(--rf-accent)]"
                      style={{ backgroundColor: 'var(--rf-accent)' }}
                    >
                      <UserIcon className="h-3.5 w-3.5" />
                    </div>
                  )}
                </button>

                {/* Center Light Beige Title Capsule */}
                <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full bg-[var(--rf-bg)] px-4 py-1.5 text-xs font-semibold text-[var(--rf-text)]">
                  {post.visibility !== '전체' && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--rf-border)] bg-[var(--rf-accent)] px-2 py-0.5 text-[10px] font-bold text-[#1d201d]">
                      <Lock className="h-2.5 w-2.5" />
                      <span>
                        {post.targetGroupNames?.[0]
                          ? post.targetGroupNames[0]
                          : post.visibility === '내가 속한 단체 전체'
                            ? '소속 단체 전체'
                            : '단체 전용'}
                      </span>
                    </span>
                  )}
                  {isAffiliationOfficiallyVerified(
                    post.authorAffiliation,
                    groups,
                    metaMap,
                    post.targetGroupIds,
                  ) && <VerifiedOrgMark size="xs" />}
                  <p className="truncate">{post.title}</p>
                </div>

                {/* Right Likes & Comments Counters */}
                <div className="flex shrink-0 items-center gap-2 pr-1 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <Heart className="h-4 w-4 fill-[var(--rf-bg)] text-[var(--rf-bg)]" />
                    <span>(+{post.likedUserIds.length})</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-flex items-center rounded-full bg-[var(--rf-bg)] px-2 py-0.5 text-[var(--rf-text)]">
                      <MessageSquareText className="h-3.5 w-3.5" />
                    </span>
                    <span>(+{post.comments.length})</span>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination Dots */}
      <div className="flex items-center justify-center gap-2 pt-2">
        {Array.from({ length: totalPages }, (_, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setCurrentPage(idx)}
            aria-label={`${idx + 1}페이지`}
            className={`h-2.5 rounded-full transition-all ${
              safePage === idx
                ? 'w-5 bg-[var(--rf-header-bg)]'
                : 'w-2.5 bg-[var(--rf-border-subtle)] hover:bg-[var(--rf-secondary)]'
            }`}
          />
        ))}
      </div>

      {/* Community Guide Modal */}
      {guideModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="rf-panel w-full max-w-md">
            <div className="rf-panel-header flex items-center justify-between px-5 py-3">
              <span className="text-sm font-bold">커뮤니티 이용 가이드</span>
              <button
                type="button"
                onClick={() => setGuideModalOpen(false)}
                className="rounded-lg p-1 hover:bg-white/10"
                aria-label="닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 p-5 text-xs leading-relaxed text-[var(--rf-text)]">
              <p className="font-bold text-sm text-[var(--rf-secondary)]">
                Routefinder 암벽 등반 커뮤니티 이용 안내
              </p>
              <ul className="list-disc space-y-1.5 pl-4 text-[var(--rf-text-muted)]">
                <li>
                  <strong>주제 구분:</strong> 모집해요(크루 구해요), 질문해요(궁금해요),
                  일상 나눠요, 등반 공유해요 말머리를 선택해 소통하세요.
                </li>
                <li>
                  <strong>노출 범위:</strong> 전체 공개 외에도 내가 속한 단체 전체 또는
                  특정 단체를 지정해 게시글을 작성할 수 있습니다.
                </li>
                <li>
                  <strong>메신저 연동:</strong> 본문에 <code>#암장명</code> 태그를
                  남기면 상세 화면에서 암장 정보로 바로 이동할 수 있습니다.
                </li>
                <li>
                  <strong>안전 매너:</strong> 비방·허위 정보·안전 수칙 위반 게시글은
                  신고 기능을 통해 제재될 수 있습니다.
                </li>
              </ul>
              <div className="pt-2 text-right">
                <button
                  type="button"
                  onClick={() => setGuideModalOpen(false)}
                  className="rounded-full px-4 py-1.5 text-xs font-bold text-[#1d201d]"
                  style={{ backgroundColor: 'var(--rf-accent)' }}
                >
                  확인
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
