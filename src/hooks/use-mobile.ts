/**
 * @file 响应式断点 Hook — 检测当前视口是否为移动端
 */
import * as React from "react"

/** 移动端断点（px），视口宽度小于此值视为移动端 */
const MOBILE_BREAKPOINT = 768

/**
 * 检测当前视口是否为移动端尺寸
 *
 * 通过 matchMedia 监听断点变化，初始值为 undefined（SSR 安全），
 * 首次 effect 执行后返回真实布尔值。
 *
 * @returns 是否为移动端视口（初始渲染返回 false）
 */
export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    }
    mql.addEventListener("change", onChange)
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    return () => mql.removeEventListener("change", onChange)
  }, [])

  return !!isMobile
}
