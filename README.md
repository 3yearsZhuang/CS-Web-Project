# 计算机协会官方主页

"计算机协会"的官方主页，采用深色极简科技美学与暖色调配色。

## 目录

- [快速开始](#快速开始)
- [项目结构](#项目结构)
- [页面结构](#页面结构)
- [认证系统](#认证系统)
- [设计规范](#设计规范)
- [开发规范](#开发规范)
- [参考文档](#参考文档)

## 快速开始

**环境要求**：Node.js 20+、pnpm 9+

```bash
pnpm install          # 安装依赖
pnpm run dev          # 启动开发服务器（默认 http://localhost:5000）
pnpm run build        # 构建生产版本
pnpm run start        # 启动生产服务器
pnpm run validate     # 类型检查 + ESLint（并行）
```

> 若端口 5000 被占用（如 macOS 的 AirPlay 接收器），可通过 `PORT=5100 pnpm run dev` 指定其它端口。开发服务器支持热更新。

## 项目结构

```
src/
├── app/
│   ├── layout.tsx                  # 根布局（Navbar、Footer、Provider）
│   ├── page.tsx                    # 首页
│   ├── globals.css                 # 全局样式与主题变量
│   ├── {login,about,directions,events,join}/page.tsx
│   └── api/supabase-config/route.ts
├── components/
│   ├── Navbar.tsx / Footer.tsx     # 全局导航与页脚
│   └── ui/                         # shadcn/ui 基础组件
├── lib/
│   ├── utils.ts                    # cn() 等工具
│   ├── supabase-config-inject.tsx  # 配置注入 Provider
│   └── supabase-browser.ts         # 浏览器端客户端
└── storage/database/
    └── supabase-client.ts          # 服务端客户端
```

## 页面结构

| 路由            | 说明                               |
| ------------- | -------------------------------- |
| `/`           | 首页 — Hero + 简短介绍 + CTA           |
| `/about`      | 关于我们 — 社团故事、理念与特色                |
| `/directions` | 技术方向 — 六大技术方向详情                  |
| `/events`     | 活动 — 年度活动与往期精彩                   |
| `/join`       | 加入我们 — 入社条件、流程与报名                |
| `/login`      | 登录/注册 — 邮箱登录 + 注册（Supabase Auth） |

## 认证系统

使用 Supabase Auth 实现用户认证：

- 邮箱登录 + 注册，密码最小长度 6 位
- 登录态通过 `x-session` header 传递
- 配置 API：`/api/supabase-config`

### 环境变量

在项目根目录创建 `.env` 文件（已在 `.gitignore` 中忽略）：

```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key  # 可选，用于服务端管理操作
```

未配置时，`/login` 页面会以降级模式渲染表单 UI 并显示提示横幅，提交按钮禁用，其余页面不受影响。

## 设计规范

### 设计理念

整体气质是"克制的热情"——不张扬、不浮夸，每一处细节都传递专业与温度。深夜工作室里，台灯暖光与屏幕冷光交织，代码在指尖流淌。

- **深色基底**：带暖调的深灰（非纯黑），沉浸但不冰冷
- **色彩克制**：琥珀金或翡翠绿点缀，避免单一蓝紫
- **渐变层次**：多色渐变（琥珀→珊瑚→紫红）创造视觉锚点
- **留白节奏**：信息密度适中，区块间有呼吸感
- **质感细节**：微妙的噪点纹理、柔和发光、精致边框

### 配色方案

| 用途    | 色值                                                   |
| ----- | ---------------------------------------------------- |
| 背景主色  | `#0f0f13`（暖调深灰）                                      |
| 背景次色  | `#1a1a1f`（区块区分）                                      |
| 主强调色  | `#d4a574`（琥珀金）                                       |
| 辅助强调色 | `#5bc9c5`（翡翠绿）                                       |
| 文字主色  | `#f0f0f0`（柔白）                                        |
| 文字次色  | `#a0a0a8`（中灰）                                        |
| 边框色   | `rgba(255,255,255,0.08)`                             |
| 渐变点缀  | `linear-gradient(135deg, #d4a574, #e88565, #c77dba)` |

### 字体排版

- 标题：Inter / PingFang SC，字重 700-800，紧凑字间距
- 正文：系统 sans-serif，16px 基准，行高 1.7
- 代码：JetBrains Mono / monospace
- 层级：Hero 56-72px → 区块标题 36-42px → 卡片标题 18-20px

### 动效与交互

- 滚动渐入（fade-up），缓动 `cubic-bezier(0.16, 1, 0.3, 1)`
- hover 微浮 + 边框提亮 + 微发光
- 过渡时长 300-500ms，追求丝滑反馈

### 设计禁忌

- 不用高饱和纯色块、廉价蓝紫渐变（避免 AI 感）
- 不用厚重阴影，改用微妙发光/边框
- 不用过大圆角（保持 8-16px）、花哨背景图案
- 不堆砌图标，保持克制

### 组件样式约定

- 卡片：`border-white/[0.06]` + `bg-[#1a1a1f]/50`
- 噪点纹理：`noise-overlay` 工具类
- 去除廉价蓝紫配色

## 开发规范

### 组件开发

优先使用 `src/components/ui/` 下的 shadcn/ui 组件，而非从零开发：

```tsx
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
```

**可用组件**：表单（`button` `input` `textarea` `select` `checkbox` `radio-group` `switch` `slider`）、布局（`card` `separator` `tabs` `accordion` `scroll-area`）、反馈（`alert` `dialog` `sonner` `progress`）、导航（`dropdown-menu` `navigation-menu` `popover` `tooltip`）、数据展示（`table` `avatar` `badge`）、其他（`calendar` `command` `carousel` `resizable` `sidebar`）。

### 路由开发

在 `src/app/` 下创建文件夹即添加路由：`src/app/about/page.tsx` → `/about`；动态路由 `src/app/posts/[id]/page.tsx`；API 路由 `src/app/api/users/route.ts`。

### 依赖管理

**必须使用 pnpm**（已配置 `preinstall` 校验，使用 npm/yarn 会报错）：

```bash
pnpm add <package>          # 添加依赖
pnpm add -D <package>       # 添加开发依赖
```

### 样式开发

使用 Tailwind CSS v4，主题变量在 `src/app/globals.css`。通过 `cn()` 合并类名：

```tsx
import { cn } from '@/lib/utils';
<div className={cn('base', condition && 'extra', className)} />
```

### 表单开发

推荐 `react-hook-form` + `zod`：

```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const schema = z.object({
  email: z.string().email('请输入有效的邮箱'),
});

export default function MyForm() {
  const form = useForm({ resolver: zodResolver(schema) });
  return <form onSubmit={form.handleSubmit(console.log)}>{/* ... */}</form>;
}
```

### 新增页面 / 组件

- **新页面**：在 `src/app/` 下创建文件夹与 `page.tsx`，按需添加 `layout.tsx`、`loading.tsx`
- **业务组件**：放 `src/components/`（非 UI 组件），组合使用 `ui/` 基础组件，用 TypeScript 定义 Props

### 关键约定

1. 必须使用 pnpm
2. 优先用 shadcn/ui 组件
3. 正确区分服务端 / 客户端组件（`'use client'`）
4. 使用 TypeScript 与 `@/` 路径别名
5. 遵循设计规范，保持深色暖色调一致性

## 参考文档

- [Next.js](https://nextjs.org/docs) · [shadcn/ui](https://ui.shadcn.com) · [Tailwind CSS](https://tailwindcss.com/docs)
- [React Hook Form](https://react-hook-form.com) · [Supabase](https://supabase.com/docs)

