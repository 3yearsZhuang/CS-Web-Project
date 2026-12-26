'use client';

/**
 * @file useResources — 学习资源站共享状态与逻辑 Hook
 *
 * 从 `app/tools/resource/page.tsx` 拆出，遵循 GENERAL 2.2「展示与容器分离」、
 * 2.4「逻辑 > 150 行提为 Hook / 组件 > 500 行拆分」。各渲染子组件复用本 Hook 返回值。
 */

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { useSearchParams, useRouter } from 'next/navigation';
import { BookOpen, Video, GraduationCap, Wrench, BookMarked, Package } from 'lucide-react';
import { useAuth } from '@/shared/hooks/use-auth';
import { checkResourceFile } from '../resource-upload';
import { apiRequest } from '@/shared/hooks/use-api-request';
import { TECH_TAGS, type TechTag } from '@/shared/utils/tech-tags';

export type ResourceType = 'all' | 'article' | 'video' | 'course' | 'tool' | 'book' | 'other';

export type TFn = (key: string, values?: Record<string, string | number | Date>) => string;

export function resourceTypeLabel(t: TFn, k: string): string {
  const map: Record<string, string> = {
    all: t('resTypeAll'),
    article: t('resTypeArticle'),
    video: t('resTypeVideo'),
    course: t('resTypeCourse'),
    tool: t('resTypeTool'),
    book: t('resTypeBook'),
    other: t('resTypeOther'),
  };
  return map[k] ?? k;
}

export const TYPE_ICONS: Record<Exclude<ResourceType, 'all'>, React.ReactNode> = {
  article: <BookOpen className="w-4 h-4" />,
  video: <Video className="w-4 h-4" />,
  course: <GraduationCap className="w-4 h-4" />,
  tool: <Wrench className="w-4 h-4" />,
  book: <BookMarked className="w-4 h-4" />,
  other: <Package className="w-4 h-4" />,
};

/** 资源类型 → 展示标签 */
export function typeLabelOf(t: TFn, type: string): string {
  return resourceTypeLabel(t, type);
}

/** 资源类型 → 展示图标 */
export function typeIconOf(t: string): React.ReactNode {
  return TYPE_ICONS[t as Exclude<ResourceType, 'all'>] ?? TYPE_ICONS.other;
}

import type { ResourceWithAuthor } from '@/modules/tools/types';

// 类型收敛（波次 B1c）：复用 tools/types 的 ResourceWithAuthor（同构 snake_case）
export type ResourceItem = ResourceWithAuthor;

export interface ResourceListData {
  resources: ResourceItem[];
  total: number;
  page: number;
  totalPages: number;
  techTagCounts: Record<string, number>;
}

const emptyForm = {
  title: '',
  url: '',
  description: '',
  resourceType: 'article' as ResourceType,
  techTags: [] as string[],
};

export function useResources() {
  const { isLoggedIn } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const t = useTranslations('toolsResource');

  const [data, setData] = useState<ResourceListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeType, setActiveType] = useState<ResourceType>('all');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [sort, setSort] = useState<'latest' | 'popular'>('latest');
  const [page, setPage] = useState(1);

  // 提交弹窗
  const [showSubmit, setShowSubmit] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [fileMode, setFileMode] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const submitting = useRef(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (activeType !== 'all') params.set('resourceType', activeType);
      if (activeTag) params.set('techTag', activeTag);
      params.set('sort', sort);
      params.set('page', String(page));
      params.set('pageSize', '20');

      const r = await apiRequest<ResourceListData>(`/api/tools/resource?${params.toString()}`);
      if (r.ok) {
        setData(r.data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [activeType, activeTag, sort, page]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (searchParams.get('submit') === '1' && isLoggedIn) {
      setShowSubmit(true);
    }
  }, [searchParams, isLoggedIn]);

  const resetSubmission = useCallback(() => {
    setForm(emptyForm);
    setSelectedFile(null);
    setFileMode(false);
    setSubmitError(null);
  }, []);

  const closeSubmit = useCallback(() => {
    if (submitting.current) return;
    setShowSubmit(false);
    setSubmitSuccess(false);
    resetSubmission();
    router.replace('/tools/resource', { scroll: false });
  }, [router, resetSubmission]);

  const chooseFileMode = (enabled: boolean) => {
    setFileMode(enabled);
    setSubmitError(null);
    setSelectedFile(null);
  };

  const selectFile = (file: File | null) => {
    const issue = file && checkResourceFile(file);
    setSelectedFile(issue ? null : file);
    const errors = {
      too_large: 'tooLarge',
      empty: 'emptyFile',
      filename: 'invalidName',
      type: 'invalidFile',
      extension: 'invalidFile',
    } as const;
    setSubmitError(issue ? t(errors[issue]) : null);
  };

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (submitting.current || submitSuccess || (fileMode && !selectedFile)) return;
      submitting.current = true;
      setSubmitLoading(true);
      setSubmitError(null);
      try {
        // Both endpoints create a pending record. Never POST a second resource for a file.
        if (fileMode && selectedFile) {
          const data = new FormData();
          data.append('file', selectedFile);
          if (form.title.trim()) data.append('title', form.title.trim());
          if (form.description.trim()) data.append('description', form.description.trim());
          data.append('resource_type', form.resourceType);
          for (const tag of form.techTags) data.append('tech_tags', tag);
          const result = await apiRequest<{ url: string }>('/api/tools/resource/upload', {
            method: 'POST',
            body: data,
          });
          if (!result.ok || typeof result.data?.url !== 'string' || !result.data.url.trim()) {
            setSubmitError(result.error ?? t('uploadFailed'));
            return;
          }
        } else {
          const result = await apiRequest('/api/tools/resource', {
            method: 'POST',
            body: {
              ...form,
              description: form.description || undefined,
              techTags: form.techTags.length ? form.techTags : undefined,
            },
          });
          if (!result.ok) {
            setSubmitError(result.error ?? t('submitFailed'));
            return;
          }
        }
        setSubmitSuccess(true);
        resetSubmission();
        void fetchData();
      } catch {
        setSubmitError(t('networkError'));
      } finally {
        submitting.current = false;
        setSubmitLoading(false);
      }
    },
    [form, fileMode, selectedFile, fetchData, resetSubmission, submitSuccess, t],
  );

  const typeTabs = useMemo(
    () =>
      (['all', 'article', 'video', 'course', 'tool', 'book', 'other'] as const).map((key, idx) => ({
        key,
        num: key === 'all' ? '00' : String(idx).padStart(2, '0'),
        label: `${resourceTypeLabel(t, key)}${key !== 'all' ? ` / ${key.charAt(0).toUpperCase() + key.slice(1)}` : ''}`,
      })),
    [t],
  );

  const techTagTabs = useMemo(() => {
    const counts = data?.techTagCounts ?? {};
    return [
      { key: '__all__', label: t('allLabel'), count: data?.total ?? 0 },
      ...TECH_TAGS.map((t: TechTag) => ({
        key: t.key,
        label: t.label,
        count: counts[t.key] ?? 0,
      })),
    ];
  }, [data, t]);

  const pages = data?.totalPages ?? 1;
  const activeTypeLabel = resourceTypeLabel(t, activeType);

  const setType = useCallback((key: string) => {
    setActiveType(key as ResourceType);
    setPage(1);
  }, []);
  const setTag = useCallback((key: string) => {
    setActiveTag(key === '__all__' ? null : key);
    setPage(1);
  }, []);
  const setSortAndReset = useCallback((s: 'latest' | 'popular') => {
    setSort(s);
    setPage(1);
  }, []);

  const openSubmit = useCallback(() => {
    router.push('/tools/resource?submit=1', { scroll: false });
  }, [router]);

  return {
    isLoggedIn,
    data,
    loading,
    activeType,
    activeTypeLabel,
    activeTag,
    sort,
    page,
    pages,
    typeTabs,
    techTagTabs,
    showSubmit,
    submitLoading,
    submitError,
    submitSuccess,
    form,
    setForm,
    fileMode,
    selectedFile,
    chooseFileMode,
    selectFile,
    setType,
    setTag,
    setSortAndReset,
    setPage,
    openSubmit,
    closeSubmit,
    handleSubmit,
  };
}

export type ResourcesState = ReturnType<typeof useResources>;
