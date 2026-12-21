/**
 * @file 全站搜索数据 hook — 防抖请求 /api/search（BFF），返回分组结果。
 * scope 由调用方（组件按路由）传入：hero 传 all，模块页传单 scope。
 */
'use client';

import { useEffect, useMemo, useState } from 'react';
import { createSearchSession } from '@3yearsz/search';
import { apiRequest } from '@/shared/hooks/use-api-request';
import type { SearchResponse, SearchScope } from '../../types';

/** 触发搜索的最小字符数（与 community 页原搜索一致） */
export const SEARCH_MIN_CHARS = 2;

export interface UseGlobalSearchOptions {
  scope: SearchScope;
  /** 每类返回条数（下拉即时结果用 5） */
  limit?: number;
  enabled?: boolean;
}

export function useGlobalSearch({ scope, limit = 5, enabled = true }: UseGlobalSearchOptions) {
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [session] = useState(() => createSearchSession(300));
  const q = query.trim();

  useEffect(() => {
    setResponse(null);
    setError(null);
    const active = enabled && q.length >= SEARCH_MIN_CHARS;
    setLoading(active);
    if (!active) return;

    const params = new URLSearchParams({ q, scope, limit: String(limit) });
    session.schedule(
      signal => apiRequest<SearchResponse>(`/api/search?${params.toString()}`, { signal }),
      outcome => {
        setLoading(false);
        if (!outcome.ok) {
          setError('search failed');
        } else if (outcome.value.ok && outcome.value.data) {
          setResponse(outcome.value.data);
        } else {
          setError(outcome.value.error ?? 'search failed');
        }
      },
    );
    return session.cancel;
  }, [q, scope, limit, enabled, session]);

  const hasResults = useMemo(
    () => !!response && Object.values(response.results).some((g) => (g?.items.length ?? 0) > 0),
    [response],
  );

  /** 清空输入与结果（下拉关闭/清除按钮） */
  function clear() {
    session.cancel();
    setLoading(false);
    setQuery('');
    setResponse(null);
    setError(null);
  }

  return { query, setQuery, response, loading, error, hasResults, clear };
}
