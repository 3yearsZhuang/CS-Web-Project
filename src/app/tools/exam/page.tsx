/**
 * @file 考试列表页（/tools/exam）
 *
 * 设计原则：
 *   - 极简编辑式 — 数字章节标记 + 工业双斜杠
 *   - Hero 折叠机制 — 首次滚动触发折叠，点击标题回顶展开
 *   - 胶囊侧边栏 — 悬浮标签切换（进行中 / 即将开始 / 历史）
 *   - 终端日志卡片 — 考试列表卡片，带状态标记和技术标签
 *
 * 视觉层次：
 *   [00] — 考试              →  Hero
 *   ─────────────────────────────────────────
 *   [01] — 考试列表          →  状态过滤 + 考试卡片网格
 *
 * 数据流：
 *   - GET /api/tools/exam?status=published → 已发布考试
 */
'use client';

import { StaggerContainer, RevealTitle, RevealItem } from '@/components/motion-primitives';
import { FloatingCapsuleSidebar, type CapsuleTab } from '@/components/floating-capsule-sidebar';
import { PageHeaderBackground } from '@/components/page-header-background';
import { useCollapsingHero } from '@/lib/client/use-collapsing-hero';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Link from 'next/link';

type ExamTab = 'ongoing' | 'upcoming' | 'ended';

interface ExamItem {
  id: string;
  title: string;
  description: string | null;
  status: 'draft' | 'published' | 'ended';
  startTime: string | null;
  endTime: string | null;
  durationMinutes: number;
  techTags: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

const TAG_LABELS: Record<string, string> = {
  web: 'Web 开发',
  ai: 'AI / ML',
  system: '系统编程',
  game: '游戏开发',
  security: '网络安全',
  mobile: '移动开发',
  data: '数据 / 数据库',
  devops: 'DevOps / 云原生',
  graphics: '图形学 / 可视化',
  hardware: '硬件 / IoT',
  algorithm: '算法 / 竞赛',
  design: 'UI / 设计',
};

function statusBadge(status: string) {
  if (status === 'published') {
    const now = new Date();
    return { label: '进行中', className: 'text-emerald-500' };
  }
  if (status === 'ended') {
    return { label: '已结束', className: 'text-[var(--muted-foreground)]' };
  }
  return { label: '草稿', className: 'text-amber-500' };
}

function formatDuration(minutes: number): string {
  if (minutes <= 0) return '不限时';
  if (minutes < 60) return `${minutes} 分钟`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h} 小时 ${m} 分钟` : `${h} 小时`;
}

export default function ExamListPage() {
  const { collapsed, capsuleVisible, onRevealComplete, onTitleClick } = useCollapsingHero();
  const [activeTab, setActiveTab] = useState<ExamTab>('ongoing');
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [loading, setLoading] = useState(true);

  const tabs: CapsuleTab[] = useMemo(
    () => [
      { key: 'ongoing', num: '01', label: '进行中' },
      { key: 'upcoming', num: '02', label: '即将开始' },
      { key: 'ended', num: '03', label: '已结束' },
    ],
    [],
  );

  const fetchExams = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/tools/exam');
      if (!res.ok) throw new Error('加载失败');
      const data = await res.json();
      setExams(data.exams ?? []);
    } catch {
      setExams([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExams();
  }, [fetchExams]);

  const now = new Date();

  const filteredExams = useMemo(() => {
    return exams.filter((exam) => {
      if (activeTab === 'ended') return exam.status === 'ended';
      if (exam.status !== 'published') return false;
      const start = exam.startTime ? new Date(exam.startTime) : null;
      const end = exam.endTime ? new Date(exam.endTime) : null;
      if (activeTab === 'ongoing') {
        if (start && start > now) return false;
        if (end && end < now) return false;
        return true;
      }
      if (activeTab === 'upcoming') {
        return start !== null && start > now;
      }
      return false;
    });
  }, [exams, activeTab, now]);

  return (
    <main className="relative pt-16">
      {/* [00] Hero */}
      <section
        data-section-nav="00|考试"
        className={`relative overflow-hidden transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          collapsed ? 'py-4' : 'py-24'
        }`}
      >
        <PageHeaderBackground pageKey="exam" />
        <StaggerContainer onComplete={onRevealComplete}>
          <div className="grid grid-cols-12 gap-0 max-w-[1600px] mx-auto px-6">
            <div className="col-span-12 md:col-span-2">
              <div className={`section-marker ${collapsed ? 'opacity-0' : 'opacity-100'} transition-opacity duration-500`}>
                [ 00 ]
              </div>
            </div>
            <div className="col-span-12 md:col-span-10">
              <RevealTitle>
                <h1
                  className={`display-serif transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    collapsed
                      ? 'text-2xl cursor-pointer hover:text-[var(--primary)]'
                      : 'text-5xl md:text-7xl'
                  }`}
                  onClick={collapsed ? onTitleClick : undefined}
                >
                  考试
                </h1>
              </RevealTitle>
              <RevealItem>
                <p className={`meta-mono text-[var(--muted-foreground)] mt-4 max-w-2xl transition-all duration-700 ${
                  collapsed ? 'opacity-0 h-0 mt-0 overflow-hidden' : 'opacity-100'
                }`}>
                  算法周赛 · 项目组考核 · 技术能力评估
                </p>
              </RevealItem>
            </div>
          </div>
        </StaggerContainer>
      </section>

      {/* [01] 考试列表 */}
      <section data-section-nav="01|考试列表" className="border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto md:pl-[72px] lg:pl-[88px]">
          <AnimatePresence>
            {capsuleVisible && (
              <FloatingCapsuleSidebar
                tabs={tabs}
                activeKey={activeTab}
                onTabChange={(key) => setActiveTab(key as ExamTab)}
                visible={capsuleVisible}
              />
            )}
          </AnimatePresence>

          <div className="px-6 py-12">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="card-minimal animate-pulse h-48"
                  />
                ))}
              </div>
            ) : filteredExams.length === 0 ? (
              <div className="text-center py-24">
                <p className="meta-mono text-[var(--muted-foreground)]">暂无考试</p>
              </div>
            ) : (
              <motion.div
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                initial="hidden"
                animate="visible"
                variants={{
                  hidden: {},
                  visible: { transition: { staggerChildren: 0.05 } },
                }}
              >
                {filteredExams.map((exam) => {
                  const badge = statusBadge(
                    activeTab === 'ended' ? 'ended' : activeTab === 'ongoing' ? 'published' : 'published',
                  );
                  return (
                    <motion.div
                      key={exam.id}
                      variants={{
                        hidden: { opacity: 0, y: 20 },
                        visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
                      }}
                    >
                      <Link
                        href={`/tools/exam/${exam.id}`}
                        className="card-minimal card-hover block p-6 group"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <h3 className="text-lg font-semibold group-hover:text-[var(--primary)] transition-colors line-clamp-1">
                            {exam.title}
                          </h3>
                          <span className={`meta-mono text-[11px] shrink-0 ml-2 ${badge.className}`}>
                            {badge.label}
                          </span>
                        </div>
                        {exam.description && (
                          <p className="text-sm text-[var(--muted-foreground)] line-clamp-2 mb-4">
                            {exam.description}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2 mb-4">
                          {exam.techTags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="meta-mono text-[10px] px-2 py-0.5 border border-[var(--border)] text-[var(--muted-foreground)]"
                            >
                              {TAG_LABELS[tag] || tag}
                            </span>
                          ))}
                          {exam.techTags.length > 3 && (
                            <span className="meta-mono text-[10px] text-[var(--muted-foreground)]/60">
                              +{exam.techTags.length - 3}
                            </span>
                          )}
                        </div>
                        <div className="meta-mono text-[11px] text-[var(--muted-foreground)]/60 flex items-center gap-4">
                          <span>⏱ {formatDuration(exam.durationMinutes)}</span>
                          {exam.startTime && (
                            <span>
                              {new Date(exam.startTime).toLocaleDateString('zh-CN', {
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                          )}
                        </div>
                      </Link>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}