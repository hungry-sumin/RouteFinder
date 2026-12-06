export type PostCategory =
  | '크루 구해요'
  | '궁금해요'
  | '일상 나눠요'
  | '등반 공유해요'
  | '기타';

export type CommunityFilterTab =
  | '전체'
  | '단체'
  | '모집해요'
  | '질문해요'
  | '일상 나눠요'
  | '등반 공유해요';

export type PostVisibility = '전체' | '내가 속한 단체 전체' | '내가 속한 단체';

export interface PostFormatting {
  fontSize: 'sm' | 'base' | 'lg';
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: 'left' | 'center' | 'right';
}

export interface CommunityReport {
  userId: string;
  reporterName?: string;
  reason: string;
  createdAt: string;
}

export type ReportTargetType = '게시글' | '댓글';

export interface CommunityReportItem {
  id: string;
  targetType: ReportTargetType;
  postId: string;
  postTitle: string;
  commentId?: string;
  targetContent: string;
  authorId: string;
  authorName: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  reportedAt: string;
}

export interface CommunityComment {
  id: string;
  postId: string;
  parentId: string | null;
  authorId: string;
  authorName: string;
  authorAvatar?: string | null;
  authorTier?: string;
  authorAffiliation?: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
  likedUserIds?: string[];
  reportedByUserIds: string[];
  reports?: CommunityReport[];
}

export interface CommunityPost {
  id: string;
  title: string;
  content: string;
  category: PostCategory;
  visibility: PostVisibility;
  targetGroupIds: string[];
  targetGroupNames?: string[];
  formatting: PostFormatting;
  imageDataUrl?: string | null;
  authorId: string;
  authorName: string;
  authorAvatar?: string | null;
  authorTier?: string;
  authorAffiliation?: string;
  likedUserIds: string[];
  comments: CommunityComment[];
  reportedByUserIds: string[];
  reports?: CommunityReport[];
  createdAt: string;
  updatedAt: string;
}

export const POST_CATEGORIES: readonly PostCategory[] = [
  '크루 구해요',
  '궁금해요',
  '일상 나눠요',
  '등반 공유해요',
  '기타',
];

export const COMMUNITY_FILTER_TABS: readonly CommunityFilterTab[] = [
  '전체',
  '단체',
  '모집해요',
  '질문해요',
  '일상 나눠요',
  '등반 공유해요',
];

export const POST_VISIBILITIES: readonly PostVisibility[] = [
  '전체',
  '내가 속한 단체 전체',
  '내가 속한 단체',
];

export const REPORT_REASONS = [
  '스팸 / 광고성 게시물',
  '욕설 / 비방 / 혐오 표현',
  '잘못된 등반 안전 정보',
  '개인정보 노출 / 기타',
] as const;

const STORAGE_KEY = 'routefinder_community_posts_v2';

function readPosts(): CommunityPost[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed as CommunityPost[];
  } catch {
    return [];
  }
}

function writePosts(posts: CommunityPost[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
  } catch {
    // Ignore storage quota errors
  }
}

export function getShortCategoryLabel(category: PostCategory): string {
  switch (category) {
    case '크루 구해요':
      return '모집';
    case '궁금해요':
      return '질문';
    case '일상 나눠요':
      return '일상';
    case '등반 공유해요':
      return '등반';
    default:
      return '기타';
  }
}

export function matchesCommunityFilter(
  post: CommunityPost,
  filter: CommunityFilterTab,
  selectedOrgId?: string | null,
): boolean {
  if (filter === '전체') return true;
  if (filter === '단체') {
    const isOrgPost =
      post.visibility === '내가 속한 단체' ||
      post.visibility === '내가 속한 단체 전체';
    if (!isOrgPost) return false;
    if (selectedOrgId && selectedOrgId !== 'all') {
      return (
        post.visibility === '내가 속한 단체' &&
        post.targetGroupIds.includes(selectedOrgId)
      );
    }
    return true;
  }
  if (filter === '모집해요') return post.category === '크루 구해요';
  if (filter === '질문해요') return post.category === '궁금해요';
  if (filter === '일상 나눠요') return post.category === '일상 나눠요';
  if (filter === '등반 공유해요') return post.category === '등반 공유해요';
  return true;
}

export function canViewPost(
  post: CommunityPost,
  currentUserId: string | null,
  joinedGroupIds: Set<string>,
): boolean {
  if (post.visibility === '전체') return true;
  if (!currentUserId) return false;
  if (post.authorId === currentUserId) return true;

  if (post.visibility === '내가 속한 단체 전체') {
    return joinedGroupIds.size > 0;
  }

  return post.targetGroupIds.some((gid) => joinedGroupIds.has(gid));
}

export function isPopularPost(post: CommunityPost): boolean {
  return post.likedUserIds.length + post.comments.length >= 10;
}

export function listCommunityPosts(): CommunityPost[] {
  return [...readPosts()].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

export function getCommunityPostById(postId: string): CommunityPost | null {
  return readPosts().find((p) => p.id === postId) ?? null;
}

export function createCommunityPost(input: {
  title: string;
  content: string;
  category: PostCategory;
  visibility: PostVisibility;
  targetGroupIds: string[];
  targetGroupNames?: string[];
  formatting: PostFormatting;
  imageDataUrl?: string | null;
  authorId: string;
  authorName: string;
  authorAvatar?: string | null;
  authorTier?: string;
  authorAffiliation?: string;
}): CommunityPost {
  const now = new Date().toISOString();
  const created: CommunityPost = {
    id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: input.title.trim(),
    content: input.content.trim(),
    category: input.category,
    visibility: input.visibility,
    targetGroupIds:
      input.visibility === '내가 속한 단체' ? input.targetGroupIds : [],
    targetGroupNames:
      input.visibility === '내가 속한 단체'
        ? (input.targetGroupNames ?? [])
        : [],
    formatting: input.formatting,
    imageDataUrl: input.imageDataUrl ?? null,
    authorId: input.authorId,
    authorName: input.authorName,
    authorAvatar: input.authorAvatar ?? null,
    authorTier: input.authorTier ?? '[클라이머]',
    authorAffiliation: input.authorAffiliation ?? '<루트파인더>',
    likedUserIds: [],
    comments: [],
    reportedByUserIds: [],
    reports: [],
    createdAt: now,
    updatedAt: now,
  };

  const posts = readPosts();
  writePosts([created, ...posts]);
  return created;
}

export function updateCommunityPost(
  postId: string,
  userId: string,
  patch: Partial<
    Pick<
      CommunityPost,
      | 'title'
      | 'content'
      | 'category'
      | 'visibility'
      | 'targetGroupIds'
      | 'targetGroupNames'
      | 'formatting'
      | 'imageDataUrl'
    >
  >,
): CommunityPost | null {
  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === postId);
  if (idx === -1 || posts[idx].authorId !== userId) return null;

  const updated: CommunityPost = {
    ...posts[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  posts[idx] = updated;
  writePosts(posts);
  return updated;
}

export function deleteCommunityPost(postId: string, userId: string): boolean {
  const posts = readPosts();
  const target = posts.find((p) => p.id === postId);
  if (!target || target.authorId !== userId) return false;
  writePosts(posts.filter((p) => p.id !== postId));
  return true;
}

export function toggleCommunityPostLike(
  postId: string,
  userId: string,
): CommunityPost | null {
  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === postId);
  if (idx === -1) return null;

  const current = posts[idx];
  const exists = current.likedUserIds.includes(userId);
  const nextLikes = exists
    ? current.likedUserIds.filter((id) => id !== userId)
    : [...current.likedUserIds, userId];

  posts[idx] = { ...current, likedUserIds: nextLikes };
  writePosts(posts);
  return posts[idx];
}

export function addCommunityComment(
  postId: string,
  input: {
    parentId: string | null;
    authorId: string;
    authorName: string;
    authorAvatar?: string | null;
    authorTier?: string;
    authorAffiliation?: string;
    content: string;
  },
): CommunityPost | null {
  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === postId);
  if (idx === -1) return null;

  const newComment: CommunityComment = {
    id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    postId,
    parentId: input.parentId,
    authorId: input.authorId,
    authorName: input.authorName,
    authorAvatar: input.authorAvatar ?? null,
    authorTier: input.authorTier ?? '[우수 빌레이어]',
    authorAffiliation: input.authorAffiliation ?? '<루트파인더>',
    content: input.content.trim(),
    createdAt: new Date().toISOString(),
    likedUserIds: [],
    reportedByUserIds: [],
    reports: [],
  };

  posts[idx] = {
    ...posts[idx],
    comments: [...posts[idx].comments, newComment],
  };
  writePosts(posts);
  return posts[idx];
}

export function toggleCommunityCommentLike(
  postId: string,
  commentId: string,
  userId: string,
): CommunityPost | null {
  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === postId);
  if (idx === -1) return null;

  posts[idx] = {
    ...posts[idx],
    comments: posts[idx].comments.map((c) => {
      if (c.id !== commentId) return c;
      const likes = c.likedUserIds ?? [];
      const exists = likes.includes(userId);
      return {
        ...c,
        likedUserIds: exists
          ? likes.filter((id) => id !== userId)
          : [...likes, userId],
      };
    }),
  };
  writePosts(posts);
  return posts[idx];
}

export function updateCommunityComment(
  postId: string,
  commentId: string,
  userId: string,
  content: string,
): CommunityPost | null {
  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === postId);
  if (idx === -1) return null;

  posts[idx] = {
    ...posts[idx],
    comments: posts[idx].comments.map((c) => {
      if (c.id !== commentId || c.authorId !== userId) return c;
      return {
        ...c,
        content: content.trim(),
        updatedAt: new Date().toISOString(),
      };
    }),
  };
  writePosts(posts);
  return posts[idx];
}

export function deleteCommunityComment(
  postId: string,
  commentId: string,
  userId: string,
): CommunityPost | null {
  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === postId);
  if (idx === -1) return null;

  const post = posts[idx];
  const target = post.comments.find((c) => c.id === commentId);
  if (!target) return null;
  if (target.authorId !== userId && post.authorId !== userId) return null;

  posts[idx] = {
    ...post,
    comments: post.comments.filter(
      (c) => c.id !== commentId && c.parentId !== commentId,
    ),
  };
  writePosts(posts);
  return posts[idx];
}

export function reportCommunityPost(
  postId: string,
  userId: string,
  reason = '기타',
  reporterName?: string,
): { post: CommunityPost | null; alreadyReported: boolean } {
  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === postId);
  if (idx === -1) return { post: null, alreadyReported: false };

  if (posts[idx].reportedByUserIds.includes(userId)) {
    return { post: posts[idx], alreadyReported: true };
  }

  posts[idx] = {
    ...posts[idx],
    reportedByUserIds: [...posts[idx].reportedByUserIds, userId],
    reports: [
      ...(posts[idx].reports ?? []),
      {
        userId,
        reporterName: reporterName ?? userId,
        reason,
        createdAt: new Date().toISOString(),
      },
    ],
  };
  writePosts(posts);
  return { post: posts[idx], alreadyReported: false };
}

export function reportCommunityComment(
  postId: string,
  commentId: string,
  userId: string,
  reason = '기타',
  reporterName?: string,
): { post: CommunityPost | null; alreadyReported: boolean } {
  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === postId);
  if (idx === -1) return { post: null, alreadyReported: false };

  const target = posts[idx].comments.find((c) => c.id === commentId);
  if (!target) return { post: posts[idx], alreadyReported: false };
  if (target.reportedByUserIds.includes(userId)) {
    return { post: posts[idx], alreadyReported: true };
  }

  posts[idx] = {
    ...posts[idx],
    comments: posts[idx].comments.map((c) => {
      if (c.id !== commentId) return c;
      return {
        ...c,
        reportedByUserIds: [...c.reportedByUserIds, userId],
        reports: [
          ...(c.reports ?? []),
          {
            userId,
            reporterName: reporterName ?? userId,
            reason,
            createdAt: new Date().toISOString(),
          },
        ],
      };
    }),
  };
  writePosts(posts);
  return { post: posts[idx], alreadyReported: false };
}

export function listCommunityReports(): CommunityReportItem[] {
  const posts = readPosts();
  const items: CommunityReportItem[] = [];

  for (const post of posts) {
    const postReports = post.reports ?? [];
    const postReportByUser = new Map(postReports.map((r) => [r.userId, r]));
    for (const r of postReports) {
      items.push({
        id: `post:${post.id}:${r.userId}`,
        targetType: '게시글',
        postId: post.id,
        postTitle: post.title,
        targetContent: `${post.title}\n${post.content}`,
        authorId: post.authorId,
        authorName: post.authorName,
        reporterId: r.userId,
        reporterName: r.reporterName ?? r.userId,
        reason: r.reason,
        reportedAt: r.createdAt,
      });
    }
    for (const userId of post.reportedByUserIds) {
      if (postReportByUser.has(userId)) continue;
      items.push({
        id: `post:${post.id}:${userId}`,
        targetType: '게시글',
        postId: post.id,
        postTitle: post.title,
        targetContent: `${post.title}\n${post.content}`,
        authorId: post.authorId,
        authorName: post.authorName,
        reporterId: userId,
        reporterName: userId,
        reason: '기타',
        reportedAt: post.updatedAt || post.createdAt,
      });
    }

    for (const cmt of post.comments) {
      const cmtReports = cmt.reports ?? [];
      const cmtReportByUser = new Map(cmtReports.map((r) => [r.userId, r]));
      for (const r of cmtReports) {
        items.push({
          id: `comment:${post.id}:${cmt.id}:${r.userId}`,
          targetType: '댓글',
          postId: post.id,
          postTitle: post.title,
          commentId: cmt.id,
          targetContent: cmt.content,
          authorId: cmt.authorId,
          authorName: cmt.authorName,
          reporterId: r.userId,
          reporterName: r.reporterName ?? r.userId,
          reason: r.reason,
          reportedAt: r.createdAt,
        });
      }
      for (const userId of cmt.reportedByUserIds) {
        if (cmtReportByUser.has(userId)) continue;
        items.push({
          id: `comment:${post.id}:${cmt.id}:${userId}`,
          targetType: '댓글',
          postId: post.id,
          postTitle: post.title,
          commentId: cmt.id,
          targetContent: cmt.content,
          authorId: cmt.authorId,
          authorName: cmt.authorName,
          reporterId: userId,
          reporterName: userId,
          reason: '기타',
          reportedAt: cmt.updatedAt || cmt.createdAt,
        });
      }
    }
  }

  return items.sort((a, b) => b.reportedAt.localeCompare(a.reportedAt));
}

export function dismissCommunityReport(target: {
  targetType: ReportTargetType;
  postId: string;
  commentId?: string;
  reporterId?: string;
}): void {
  const posts = readPosts();
  const next = posts.map((post) => {
    if (post.id !== target.postId) return post;

    if (target.targetType === '게시글') {
      if (!target.reporterId) {
        return { ...post, reportedByUserIds: [], reports: [] };
      }
      return {
        ...post,
        reportedByUserIds: post.reportedByUserIds.filter(
          (id) => id !== target.reporterId,
        ),
        reports: (post.reports ?? []).filter(
          (r) => r.userId !== target.reporterId,
        ),
      };
    }

    return {
      ...post,
      comments: post.comments.map((cmt) => {
        if (cmt.id !== target.commentId) return cmt;
        if (!target.reporterId) {
          return { ...cmt, reportedByUserIds: [], reports: [] };
        }
        return {
          ...cmt,
          reportedByUserIds: cmt.reportedByUserIds.filter(
            (id) => id !== target.reporterId,
          ),
          reports: (cmt.reports ?? []).filter(
            (r) => r.userId !== target.reporterId,
          ),
        };
      }),
    };
  });

  writePosts(next);
}

export function adminDeleteReportedTarget(target: {
  targetType: ReportTargetType;
  postId: string;
  commentId?: string;
}): void {
  const posts = readPosts();
  if (target.targetType === '게시글') {
    writePosts(posts.filter((p) => p.id !== target.postId));
    return;
  }

  const next = posts.map((post) => {
    if (post.id !== target.postId) return post;
    return {
      ...post,
      comments: post.comments.filter(
        (cmt) => cmt.id !== target.commentId && cmt.parentId !== target.commentId,
      ),
    };
  });
  writePosts(next);
}
