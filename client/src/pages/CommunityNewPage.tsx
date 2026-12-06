import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  Bold,
  ImagePlus,
  Italic,
  Underline,
  X,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { VerifiedOrgMark } from '../components/common/VerifiedOrgMark';
import { useAuth } from '../contexts/AuthContext';
import { useCrewMetaMap } from '../hooks/useCrewMetaMap';
import { useSpots } from '../hooks/useSpots';
import { fetchGroups, fetchMyJoinedGroupIds } from '../services/communityApi';
import {
  POST_CATEGORIES,
  createCommunityPost,
  getCommunityPostById,
  updateCommunityPost,
  type PostCategory,
  type PostFormatting,
  type PostVisibility,
} from '../services/communityService';
import {
  isGroupOfficiallyVerified,
  isOrganizationGroup,
} from '../utils/crewMetaStorage';
import { findTagAutocompleteCandidates } from '../utils/tagParser';

export function CommunityNewPage() {
  const { user } = useAuth();
  const { spots } = useSpots();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editPostId = searchParams.get('edit');
  const initialOrgId = searchParams.get('orgId');
  const queryClient = useQueryClient();
  const metaMap = useCrewMetaMap();

  const [category, setCategory] = useState<PostCategory>('크루 구해요');
  const [visibility, setVisibility] = useState<PostVisibility>(
    initialOrgId ? '내가 속한 단체' : '전체',
  );
  const [targetGroupIds, setTargetGroupIds] = useState<string[]>(
    initialOrgId ? [initialOrgId] : [],
  );
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [agreedRules, setAgreedRules] = useState(false);

  const [formatting, setFormatting] = useState<PostFormatting>({
    fontSize: 'base',
    bold: false,
    italic: false,
    underline: false,
    align: 'left',
  });

  useEffect(() => {
    if (!editPostId || !user) return;
    const existing = getCommunityPostById(editPostId);
    if (!existing || existing.authorId !== user.id) return;
    setCategory(existing.category);
    setVisibility(existing.visibility);
    setTargetGroupIds(existing.targetGroupIds);
    setTitle(existing.title);
    setContent(existing.content);
    setFormatting(existing.formatting);
    setImageDataUrl(existing.imageDataUrl ?? null);
    setAgreedRules(true);
  }, [editPostId, user]);

  const { data: groups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: fetchGroups,
    enabled: Boolean(user),
  });

  const { data: joinedIds = [] } = useQuery({
    queryKey: ['my-joined-groups', user?.id],
    queryFn: () => fetchMyJoinedGroupIds(user!.id),
    enabled: Boolean(user),
  });

  const myOrganizations = useMemo(() => {
    if (!user) return [];
    const set = new Set(joinedIds);
    return groups.filter(
      (g) =>
        (g.createdBy === user.id || set.has(g.id)) &&
        isOrganizationGroup(g, metaMap),
    );
  }, [groups, joinedIds, metaMap, user]);

  const autocompleteSpots = useMemo(
    () => findTagAutocompleteCandidates(content, spots),
    [content, spots],
  );

  const handleSelectSpotTag = (spotName: string) => {
    setContent((prev) =>
      prev.replace(/(^|\s)#([가-힣a-zA-Z0-9_-]*)$/, `$1#${spotName} `),
    );
  };

  const toggleTargetGroup = (groupId: string) => {
    setTargetGroupIds((prev) =>
      prev.includes(groupId)
        ? prev.filter((id) => id !== groupId)
        : [...prev, groupId],
    );
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('이미지 파일만 첨부할 수 있습니다.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('이미지 크기는 2MB 이하만 첨부할 수 있습니다.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!agreedRules) {
      toast.error('커뮤니티 이용 수칙 동의가 필요합니다.');
      return;
    }
    if (!title.trim() || !content.trim()) {
      toast.error('제목과 내용을 모두 입력해 주세요.');
      return;
    }
    if (visibility === '내가 속한 단체' && targetGroupIds.length === 0) {
      toast.error('노출할 단체를 1개 이상 선택해 주세요.');
      return;
    }

    const selectedOrgNames = myOrganizations
      .filter((org) => targetGroupIds.includes(org.id))
      .map((org) => metaMap[org.id]?.titleOverride ?? org.title);
    const primaryAffiliation = myOrganizations[0]
      ? `<${metaMap[myOrganizations[0].id]?.titleOverride ?? myOrganizations[0].title}>`
      : undefined;

    if (editPostId) {
      updateCommunityPost(editPostId, user.id, {
        title,
        content,
        category,
        visibility,
        targetGroupIds: visibility === '내가 속한 단체' ? targetGroupIds : [],
        targetGroupNames:
          visibility === '내가 속한 단체' ? selectedOrgNames : [],
        formatting,
        imageDataUrl,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['community-posts'] }),
        queryClient.invalidateQueries({ queryKey: ['community-post', editPostId] }),
      ]);
      toast.success('게시글이 수정되었습니다.');
      navigate(`/community/${editPostId}`);
      return;
    }

    createCommunityPost({
      title,
      content,
      category,
      visibility,
      targetGroupIds,
      targetGroupNames: selectedOrgNames,
      formatting,
      imageDataUrl,
      authorId: user.id,
      authorName: user.name,
      authorAvatar: user.avatar,
      authorAffiliation: primaryAffiliation,
    });

    await queryClient.invalidateQueries({ queryKey: ['community-posts'] });
    toast.success('게시글이 등록되었습니다.');
    navigate('/community');
  };

  const textSizeClass =
    formatting.fontSize === 'sm'
      ? 'text-xs'
      : formatting.fontSize === 'lg'
        ? 'text-base'
        : 'text-sm';
  const alignClass =
    formatting.align === 'center'
      ? 'text-center'
      : formatting.align === 'right'
        ? 'text-right'
        : 'text-left';

  return (
    <div className="space-y-4">
      {/* Subheader + Back Link + Divider */}
      <div className="relative flex items-center justify-center pb-2">
        <Link
          to="/community"
          className="absolute left-0 inline-flex items-center gap-1 rounded-full border border-[var(--rf-border)] bg-[var(--rf-surface)] px-3 py-1 text-xs font-semibold text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>목록</span>
        </Link>
        <h2 className="text-base font-bold text-[var(--rf-text)]">
          커뮤니티 글쓰기
        </h2>
      </div>
      <div className="h-[2px] w-full bg-[var(--rf-border)]" />

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Topic Category & Visibility Box */}
        <div className="space-y-3 rounded-2xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] p-4 text-xs">
          {/* Row 1: 주제 구분 */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-[var(--rf-text)]">
              주제 구분 &nbsp;|
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {POST_CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full border-[1.5px] border-[var(--rf-border)] px-3 py-1 font-semibold transition-colors ${
                      active
                        ? 'bg-[var(--rf-secondary)] text-[var(--rf-text-on-dark)]'
                        : 'bg-[var(--rf-bg)] text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 2: 내 단체 태그 설정 (공개 범위) */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-[var(--rf-text)]">
              내 단체 태그 |
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  {
                    key: '전체',
                    label: '전체 공개 (단체 아니어도 볼 수 있음)',
                  },
                  {
                    key: '내가 속한 단체 전체',
                    label: '단체만 보기 (내 소속 단체 전체)',
                  },
                  {
                    key: '내가 속한 단체',
                    label: '단체만 보기 (특정 단체 선택)',
                  },
                ] as const
              ).map((vis) => {
                const active = visibility === vis.key;
                return (
                  <button
                    key={vis.key}
                    type="button"
                    onClick={() => {
                      setVisibility(vis.key);
                      if (
                        vis.key === '내가 속한 단체' &&
                        targetGroupIds.length === 0 &&
                        myOrganizations.length === 1
                      ) {
                        setTargetGroupIds([myOrganizations[0].id]);
                      }
                    }}
                    className={`rounded-full border-[1.5px] border-[var(--rf-border)] px-3 py-1 font-semibold transition-colors ${
                      active
                        ? 'bg-[var(--rf-secondary)] text-[var(--rf-text-on-dark)]'
                        : 'bg-[var(--rf-bg)] text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]'
                    }`}
                  >
                    {vis.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Multi-select Organization Picker when '내가 속한 단체' */}
          {visibility === '내가 속한 단체' && (
            <div className="rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-bg)] p-3">
              <p className="mb-2 text-[11px] font-bold text-[var(--rf-text-muted)]">
                전용 노출할 소속 단체 선택 (복수 선택 가능 · 크루 제외)
              </p>
              {myOrganizations.length === 0 ? (
                <p className="text-[11px] text-rose-700">
                  현재 소속된 단체가 없습니다. 오른쪽 등반 메신저 &gt; 단체 설정/참여하기에서
                  단체에 가입하거나 &apos;전체 공개&apos;를 선택해 주세요.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {myOrganizations.map((org) => {
                    const checked = targetGroupIds.includes(org.id);
                    const orgName = metaMap[org.id]?.titleOverride ?? org.title;
                    const verified = isGroupOfficiallyVerified(org.id, metaMap);
                    return (
                      <button
                        key={org.id}
                        type="button"
                        onClick={() => toggleTargetGroup(org.id)}
                        className={`inline-flex items-center gap-1 rounded-full border border-[var(--rf-border)] px-3 py-1 text-[11px] font-semibold ${
                          checked
                            ? 'bg-[var(--rf-accent)] text-[#1d201d]'
                            : 'bg-[var(--rf-surface-elevated)] text-[var(--rf-text)]'
                        }`}
                      >
                        {verified && <VerifiedOrgMark size="xs" />}
                        <span>
                          {checked ? '✓ ' : ''}
                          {orgName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Title Input */}
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="제목을 입력하세요"
          className="w-full rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface-elevated)] px-4 py-2 text-sm font-semibold text-[var(--rf-text)] placeholder:text-[var(--rf-text-muted)] focus:outline-none"
          required
        />

        {/* Editor Box (Sage Toolbar + Warm Beige Body + Sage Publish Bar) */}
        <div className="overflow-hidden rounded-2xl border-[1.5px] border-[var(--rf-border)]">
          {/* Top Sage Toolbar */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-b-[1.5px] border-[var(--rf-border)] px-3.5 py-2 text-xs"
            style={{ backgroundColor: 'var(--rf-accent)' }}
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={formatting.fontSize}
                onChange={(e) =>
                  setFormatting((prev) => ({
                    ...prev,
                    fontSize: e.target.value as PostFormatting['fontSize'],
                  }))
                }
                className="rounded-lg border border-[var(--rf-border)] bg-[var(--rf-bg)] px-2 py-1 text-[11px] font-bold text-[var(--rf-text)]"
                aria-label="글씨 크기"
              >
                <option value="sm">작게</option>
                <option value="base">보통</option>
                <option value="lg">크게</option>
              </select>

              <button
                type="button"
                onClick={() =>
                  setFormatting((p) => ({ ...p, bold: !p.bold }))
                }
                className={`rounded-lg border border-[var(--rf-border)] p-1.5 ${
                  formatting.bold
                    ? 'bg-[var(--rf-secondary)] text-white'
                    : 'bg-[var(--rf-bg)] text-[var(--rf-text)]'
                }`}
                aria-label="굵게"
              >
                <Bold className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() =>
                  setFormatting((p) => ({ ...p, italic: !p.italic }))
                }
                className={`rounded-lg border border-[var(--rf-border)] p-1.5 ${
                  formatting.italic
                    ? 'bg-[var(--rf-secondary)] text-white'
                    : 'bg-[var(--rf-bg)] text-[var(--rf-text)]'
                }`}
                aria-label="기울임"
              >
                <Italic className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() =>
                  setFormatting((p) => ({ ...p, underline: !p.underline }))
                }
                className={`rounded-lg border border-[var(--rf-border)] p-1.5 ${
                  formatting.underline
                    ? 'bg-[var(--rf-secondary)] text-white'
                    : 'bg-[var(--rf-bg)] text-[var(--rf-text)]'
                }`}
                aria-label="밑줄"
              >
                <Underline className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() =>
                  setFormatting((p) => ({ ...p, align: 'left' }))
                }
                className={`rounded-lg border border-[var(--rf-border)] p-1.5 ${
                  formatting.align === 'left'
                    ? 'bg-[var(--rf-secondary)] text-white'
                    : 'bg-[var(--rf-bg)] text-[var(--rf-text)]'
                }`}
                aria-label="왼쪽 정렬"
              >
                <AlignLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setFormatting((p) => ({ ...p, align: 'center' }))
                }
                className={`rounded-lg border border-[var(--rf-border)] p-1.5 ${
                  formatting.align === 'center'
                    ? 'bg-[var(--rf-secondary)] text-white'
                    : 'bg-[var(--rf-bg)] text-[var(--rf-text)]'
                }`}
                aria-label="가운데 정렬"
              >
                <AlignCenter className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setFormatting((p) => ({ ...p, align: 'right' }))
                }
                className={`rounded-lg border border-[var(--rf-border)] p-1.5 ${
                  formatting.align === 'right'
                    ? 'bg-[var(--rf-secondary)] text-white'
                    : 'bg-[var(--rf-bg)] text-[var(--rf-text)]'
                }`}
                aria-label="오른쪽 정렬"
              >
                <AlignRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--rf-border)] bg-[var(--rf-bg)] px-3 py-1 text-[11px] font-bold text-[var(--rf-text)] hover:bg-[var(--rf-surface-elevated)]">
              <ImagePlus className="h-3.5 w-3.5" />
              <span>사진 첨부</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          {/* Warm Beige Editor Body */}
          <div className="bg-[var(--rf-bg)] p-4">
            {autocompleteSpots.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1 rounded-xl border border-[var(--rf-border)] bg-[var(--rf-surface-elevated)] p-2">
                <span className="mr-1 text-[11px] font-semibold text-[var(--rf-text-muted)]">
                  암장 태그 추천:
                </span>
                {autocompleteSpots.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelectSpotTag(s.name)}
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-[#1d201d]"
                    style={{ backgroundColor: 'var(--rf-accent)' }}
                  >
                    #{s.name}
                  </button>
                ))}
              </div>
            )}

            <textarea
              rows={9}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="> 작성할 내용 (#암장명 태그 입력 가능)"
              className={`w-full resize-y bg-transparent text-[var(--rf-text)] placeholder:text-[var(--rf-text-muted)] focus:outline-none ${textSizeClass} ${alignClass} ${
                formatting.bold ? 'font-bold' : 'font-normal'
              } ${formatting.italic ? 'italic' : ''} ${
                formatting.underline ? 'underline' : ''
              }`}
              required
            />

            {imageDataUrl && (
              <div className="relative mt-3 inline-block">
                <img
                  src={imageDataUrl}
                  alt="첨부 미리보기"
                  className="max-h-56 rounded-xl border border-[var(--rf-border)] object-contain"
                />
                <button
                  type="button"
                  onClick={() => setImageDataUrl(null)}
                  className="absolute right-2 top-2 rounded-full bg-[var(--rf-header-bg)] p-1 text-white"
                  aria-label="첨부 이미지 삭제"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Bottom Sage Publish Bar */}
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-t-[1.5px] border-[var(--rf-border)] px-4 py-2.5"
            style={{ backgroundColor: 'var(--rf-accent)' }}
          >
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#1d201d]">
              <input
                type="checkbox"
                checked={agreedRules}
                onChange={(e) => setAgreedRules(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--rf-border)]"
              />
              <span>(필수) 커뮤니티 이용 수칙을 준수하였습니다.</span>
            </label>

            <button
              type="submit"
              disabled={!agreedRules}
              className="rounded-full border border-[var(--rf-border)] px-6 py-1.5 text-xs font-bold text-[var(--rf-text-on-dark)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
              style={{ backgroundColor: 'var(--rf-secondary)' }}
            >
              게시하기
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
