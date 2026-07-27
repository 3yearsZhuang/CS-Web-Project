/**
 * @file 社区聚合服务层 — Feed 聚合查询
 *
 * 设计原则：
 *   - 跨模块只读聚合，不写入任何模块的数据库
 *   - 复用各模块的 list* 函数，不直接访问 DB（避免耦合 schema）
 *   - 内存中合并 + 排序 + 分页（三源数据量在数百级别，性能可接受）
 *   - 若未来数据量增长，可改为 DB 层 UNION 查询
 *
 * 数据流：
 *   - listTopics()  → ForumTopic[]
 *   - listPosts()   → BlogPost[]
 *   - listMembers() → MemberItem[]
 *   - 按 sortAt 倒序合并，切片分页
 *
 * 安全：
 *   - 仅返回各模块已公开的数据（published 主题、published 文章、active 成员）
 *   - 不暴露内部字段（hiddenBy 等），由各模块的 list* 函数保证
 */
import { listTopics } from '@/modules/forum/server';
import { listPosts } from '@/modules/blog/server';
import { listMembers, listAllTechTags } from '@/modules/members/server';
import type {
  FeedItem,
  FeedKind,
  FeedQuery,
  FeedTag,
  FeedTopicItem,
  FeedPostItem,
  FeedMemberItem,
  PaginatedFeed,
} from '../types';

/** 默认每页条数 — 兼顾信息密度与首屏性能 */
const DEFAULT_PAGE_SIZE = 20;
/** 最大每页条数 — 防止滥用 */
const MAX_PAGE_SIZE = 50;

/** 论坛主题 → Feed 项 */
function toTopicFeed(topic: ReturnType<typeof listTopics>['items'][number]): FeedTopicItem {
  return {
    kind: 'topic',
    sortAt: topic.lastReplyAt ?? topic.createdAt,
    data: topic,
  };
}

/** 博客文章 → Feed 项 */
function toPostFeed(post: ReturnType<typeof listPosts>['posts'][number]): FeedPostItem {
  return {
    kind: 'post',
    sortAt: post.publishedAt ?? post.createdAt,
    data: post,
  };
}

/** 成员 → Feed 项 */
function toMemberFeed(member: ReturnType<typeof listMembers>[number]): FeedMemberItem {
  return {
    kind: 'member',
    sortAt: member.joinedAt,
    data: member,
  };
}

/** 标签匹配：检查 Feed 项是否包含指定标签 */
function itemMatchesTag(item: FeedItem, tag: string): boolean {
  const t = tag.toLowerCase();
  switch (item.kind) {
    case 'topic':
      // 主题匹配版块名 + 标题包含（无独立 tags 字段）
      return (
        (item.data.category?.name?.toLowerCase().includes(t) ?? false) ||
        item.data.title.toLowerCase().includes(t)
      );
    case 'post':
      // 文章匹配 tags 数组 + category
      return (
        item.data.tags.some((tag) => tag.toLowerCase().includes(t)) ||
        item.data.category.toLowerCase().includes(t)
      );
    case 'member':
      // 成员匹配 techTags
      return item.data.techTags.some((tag) => tag.toLowerCase().includes(t));
  }
}

/** 关键词匹配：检查 Feed 项标题/摘要是否包含关键词 */
function itemMatchesSearch(item: FeedItem, search: string): boolean {
  const q = search.toLowerCase().trim();
  if (!q) return true;
  switch (item.kind) {
    case 'topic':
      return (
        item.data.title.toLowerCase().includes(q) ||
        item.data.contentMarkdown.toLowerCase().includes(q)
      );
    case 'post':
      return (
        item.data.title.toLowerCase().includes(q) ||
        (item.data.excerpt?.toLowerCase().includes(q) ?? false)
      );
    case 'member':
      return (
        (item.data.displayName?.toLowerCase().includes(q) ?? false) ||
        (item.data.bio?.toLowerCase().includes(q) ?? false)
      );
  }
}

/**
 * 获取聚合 Feed
 *
 * 并行查询三源 → 合并 → 过滤 → 排序 → 分页
 */
export function getFeed(query: FeedQuery = {}): PaginatedFeed {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, query.pageSize ?? DEFAULT_PAGE_SIZE),
  );

  // 并行加载三源数据（各取最近 100 条以保证聚合后有足够分页空间）
  const topics = query.kind && query.kind !== 'topic' ? [] : listTopics({ pageSize: 100 }).items;
  const posts =
    query.kind && query.kind !== 'post'
      ? []
      : listPosts({ status: 'published', pageSize: 100 }).posts;
  const members = query.kind && query.kind !== 'member' ? [] : listMembers();

  // 转换为 Feed 项
  const items: FeedItem[] = [
    ...topics.map(toTopicFeed),
    ...posts.map(toPostFeed),
    ...members.map(toMemberFeed),
  ];

  // 标签过滤
  const filtered = items.filter((item) => {
    if (query.tag && !itemMatchesTag(item, query.tag)) return false;
    if (query.search && !itemMatchesSearch(item, query.search)) return false;
    return true;
  });

  // 按 sortAt 倒序
  filtered.sort((a, b) => b.sortAt.localeCompare(a.sortAt));

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;
  const pageItems = filtered.slice(start, start + pageSize);

  return {
    items: pageItems,
    total,
    page,
    pageSize,
    totalPages,
  };
}

/**
 * 获取聚合标签列表
 *
 * 合并三源的标签：论坛版块名、博客分类、成员 techTags
 */
export function getFeedTags(): FeedTag[] {
  const tagMap = new Map<string, { topicCount: number; postCount: number; memberCount: number }>();

  // 论坛版块名作为标签
  const topics = listTopics({ pageSize: 200 }).items;
  for (const topic of topics) {
    const catName = topic.category?.name;
    if (!catName) continue;
    const entry = tagMap.get(catName) ?? { topicCount: 0, postCount: 0, memberCount: 0 };
    entry.topicCount++;
    tagMap.set(catName, entry);
  }

  // 博客 tags + category
  const posts = listPosts({ status: 'published', pageSize: 200 }).posts;
  for (const post of posts) {
    for (const tag of post.tags) {
      const entry = tagMap.get(tag) ?? { topicCount: 0, postCount: 0, memberCount: 0 };
      entry.postCount++;
      tagMap.set(tag, entry);
    }
    // category 也作为标签
    const catEntry = tagMap.get(post.category) ?? { topicCount: 0, postCount: 0, memberCount: 0 };
    catEntry.postCount++;
    tagMap.set(post.category, catEntry);
  }

  // 成员 techTags
  const memberTags = listAllTechTags();
  for (const tag of memberTags) {
    const entry = tagMap.get(tag) ?? { topicCount: 0, postCount: 0, memberCount: 0 };
    // 仅记录标签存在，不计算具体成员数（listAllTechTags 不返回 count）
    entry.memberCount = 1;
    tagMap.set(tag, entry);
  }

  return Array.from(tagMap.entries())
    .map(([tag, counts]) => ({ tag, ...counts }))
    .sort((a, b) => b.topicCount + b.postCount + b.memberCount - (a.topicCount + a.postCount + a.memberCount));
}

/**
 * 获取 Feed 总览统计
 */
export function getFeedStats(): {
  topicCount: number;
  postCount: number;
  memberCount: number;
} {
  return {
    topicCount: listTopics({ pageSize: 1 }).total,
    postCount: listPosts({ status: 'published', pageSize: 1 }).total,
    memberCount: listMembers().length,
  };
}
