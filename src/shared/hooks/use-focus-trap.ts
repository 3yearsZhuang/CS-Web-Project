/**
 * @file src/shared/hooks/use-focus-trap.ts — 焦点陷阱 hook
 *
 * 设计原则：
 *   - 打开时聚焦容器内首个可聚焦元素
 *   - Tab / Shift+Tab 循环限制在容器内
 *   - 关闭时还原焦点到触发元素
 *
 * 无障碍合规：
 *   - WAI-ARIA Dialog Pattern：模态打开时焦点移入，关闭后归还触发元素
 *   - 键盘用户无法 Tab 离开模态/抽屉/下拉
 *
 * 用法：
 *   const trapRef = useRef<HTMLDivElement>(null);
 *   useFocusTrap(isOpen, trapRef);
 *   return <div ref={trapRef}>...</div>;
 */
import { useEffect, type RefObject } from 'react';

/** 可聚焦元素选择器（含 href <a>、<button>、<input>、<textarea>、<select>、[tabindex]） */
const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'textarea:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/**
 * 在指定容器内实现焦点陷阱
 *
 * @param active    是否激活焦点陷阱（true 时捕获焦点）
 * @param containerRef 容器 ref，焦点将被限制在此容器内
 */
export function useFocusTrap(
  active: boolean,
  containerRef: RefObject<HTMLElement | null>,
): void {
  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;

    // 记录触发元素，关闭后还原焦点
    const previouslyFocused = document.activeElement as HTMLElement | null;

    // 聚焦容器内首个可聚焦元素
    const focusables = container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
    if (focusables.length > 0) {
      focusables[0].focus();
    } else {
      // 无可聚焦元素时聚焦容器本身（需有 tabindex=-1）
      container.setAttribute('tabindex', '-1');
      container.focus();
    }

    /**
     * Tab 循环处理：在容器首尾元素间循环
     *
     * containerLocal 是 container 的非空快照，闭包内 TypeScript 能识别其非空。
     */
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Tab') return;
      const containerLocal = container;
      if (!containerLocal) return;

      const currentFocus = document.activeElement;
      const focusableList = Array.from(
        containerLocal.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      );
      if (focusableList.length === 0) {
        e.preventDefault();
        return;
      }

      const first = focusableList[0];
      const last = focusableList[focusableList.length - 1];

      if (e.shiftKey) {
        // Shift+Tab：在首个元素上时跳到末尾
        if (currentFocus === first || !containerLocal.contains(currentFocus)) {
          e.preventDefault();
          last.focus();
        }
      } else {
        // Tab：在末尾元素上时跳到首个
        if (currentFocus === last || !containerLocal.contains(currentFocus)) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    container.addEventListener('keydown', handleKeyDown);

    return () => {
      container.removeEventListener('keydown', handleKeyDown);
      // 还原焦点到触发元素
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
    };
  }, [active, containerRef]);
}
