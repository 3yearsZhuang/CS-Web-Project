'use client';

/**
 * @file useApiRequest — 客户端共享数据获取原语（C-19 收敛收尾）
 *
 * 统一前端 BFF 调用的「错误处理 + 加载态 + JSON 解析」样板，消除 40+ 模块各自裸 fetch 的
 * 不一致（错误归一、Content-Type、状态判定）。与后端 `backend-client.ts`（`server-only`）互补：
 * 本文件为**客户端**原语，不依赖 HttpOnly Cookie 注入等 BFF 服务端能力。
 *
 * 提供：
 *  - `apiRequest<T>(path, init?)`：一次调用的 thin wrapper，返回结构化 { ok, status, data, error }
 *  - `useApiRequest<T>(path, options?)`：React hook 版，带 data/error/loading 态与可选立即拉取
 */

import { useCallback, useEffect, useRef, useState } from 'react';

export interface ApiRequestResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
  code?: string | null;
}

export interface ApiRequestInit {
  signal?: AbortSignal;
  method?: string;
  /** 对象会被 JSON.stringify 并自动加 Content-Type: application/json */
  body?: unknown;
  headers?: Record<string, string>;
  /** 透传 fetch cache 策略（如 'no-store'），默认不设置 */
  cache?: RequestCache;
}

/**
 * 从响应体提取可读错误信息。
 * 兼容两种错误体：后端规范 `ErrorResponse.message` 与社区域历史端点返回的 `{ error }`。
 * 优先 `message`（规范），缺失时回退 `error`，再否则 fallback —— 避免 server 错误消息被丢弃。
 */
function extractError(body: unknown, fallback: string): string {
  const b = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;
  if (typeof b.message === 'string' && b.message.length > 0) return b.message;
  if (typeof b.error === 'string' && b.error.length > 0) return b.error;
  return fallback;
}

/** 从响应体提取业务错误码：兼容 BFF normalizeError 的 `code` 与后端 ErrorResponse 的 `errorCode`。 */
function extractCode(body: unknown): string | null {
  const b = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;
  if (typeof b.code === 'string') return b.code;
  if (typeof b.errorCode === 'string') return b.errorCode;
  return null;
}

/**
 * 薄封装一次 fetch：自动 JSON 解析、统一错误提取、网络异常兜底。
 * 不抛异常——调用方据 result.ok / result.error 处理。
 */
/**
 * 判断 body 是否为「原始型」（应原样透传、不 JSON 序列化、不强制 Content-Type）。
 * 典型：FormData（文件上传）、Blob、URLSearchParams。
 */
function isRawBody(body: unknown): body is BodyInit {
  return (
    typeof FormData !== 'undefined' && body instanceof FormData ||
    typeof Blob !== 'undefined' && body instanceof Blob ||
    typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams
  );
}

export async function apiRequest<T = unknown>(
  path: string,
  init?: ApiRequestInit,
): Promise<ApiRequestResult<T>> {
  const raw = isRawBody(init?.body);
  const opts: RequestInit = {
    method: init?.method ?? 'GET',
    headers:
      !raw && init?.body !== undefined
        ? { 'Content-Type': 'application/json', ...(init.headers ?? {}) }
        : init?.headers,
    body: raw ? (init?.body as BodyInit) : init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: init?.cache,
    signal: init?.signal,
  };
  try {
    const res = await fetch(path, opts);
    // 解析响应体：优先 res.text()（兼容空响应体场景，空串→null）。
    // 若响应对象未实现 text()（部分测试桩仅实现 json()），退化为 JSON 序列化，
    // 保证数据/状态码正确解析（真实 fetch Response 必有 text()，生产行为不变）。
    let text: string;
    if (typeof (res as { text?: unknown }).text === 'function') {
      text = await res.text();
    } else {
      const fb =
        typeof (res as { json?: unknown }).json === 'function'
          ? await (res as { json: () => Promise<unknown> }).json()
          : null;
      text = JSON.stringify(fb ?? null);
    }
    const data = (text ? (JSON.parse(text) as T) : null) as T | null;
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: null,
        error: extractError(data, `请求失败 (${res.status})`),
        code: extractCode(data),
      };
    }
    return { ok: true, status: res.status, data, error: null };
  } catch {
    return { ok: false, status: 0, data: null, error: '网络错误' };
  }
}

export interface UseApiRequestState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

export interface UseApiRequestOptions extends ApiRequestInit {
  /** 挂载时立即拉取（默认 false） */
  immediate?: boolean;
}

/**
 * React hook 版：带 data/error/loading 态，run() 可手动触发或覆盖参数。
 * 适用于「拉一个资源并渲染」的简单场景；复杂乐观更新仍用 apiRequest 自行编排。
 */
export function useApiRequest<T = unknown>(path: string | null, options?: UseApiRequestOptions) {
  const [state, setState] = useState<UseApiRequestState<T>>({
    data: null,
    error: null,
    loading: false,
  });
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = useCallback(
    async (override?: ApiRequestInit): Promise<ApiRequestResult<T>> => {
      if (!path) {
        return { ok: false, status: 0, data: null, error: 'no-path' } as ApiRequestResult<T>;
      }
      setState((s) => ({ ...s, loading: true, error: null }));
      const result = await apiRequest<T>(path, {
        method: options?.method,
        body: options?.body,
        headers: options?.headers,
        cache: options?.cache,
        ...override,
      });
      if (mounted.current) {
        setState({ data: result.data, error: result.error, loading: false });
      }
      return result;
    },
    [path, options?.method, options?.body, options?.headers, options?.cache],
  );

  useEffect(() => {
    if (options?.immediate && path) {
      void run();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  return { ...state, run };
}
