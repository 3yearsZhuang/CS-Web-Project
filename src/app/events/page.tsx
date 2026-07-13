/**
 * @file 活动页面（/events）
 *
 * 展示即将举办的年度活动（含日期、状态、详情）与往期活动回顾。
 */
export const metadata = {
  title: '活动',
  description: '计算机协会年度活动与精彩瞬间。',
};

/** 活动页面组件 */
export default function EventsPage() {
  /** 即将举办的活动列表 */
  const events = [
    {
      date: '2025.09',
      title: '新生技术训练营',
      desc: '为期两周的编程入门集训，从零开始搭建你的第一个项目。由资深成员手把手教学，快速掌握编程基础。',
      status: '报名中',
      color: '#d4a574',
      details: ['编程基础入门', '项目实战演练', '团队协作开发', '成果展示答辩'],
    },
    {
      date: '2025.10',
      title: '校园黑客松 48h',
      desc: '48 小时极限编程挑战，组队完成一个完整产品原型。激发创意，挑战极限，体验从零到一的产品开发流程。',
      status: '即将开始',
      color: '#5bc9c5',
      details: ['48小时极限挑战', '自由组队', '导师指导', '奖金丰厚'],
    },
    {
      date: '2025.11',
      title: '开源之秋 Tech Talk',
      desc: '邀请业界工程师分享开源项目经验与职业发展路径。了解行业前沿，拓展视野，建立人脉。',
      status: '筹备中',
      color: '#e88565',
      details: ['业界嘉宾分享', '开源项目经验', '职业发展建议', 'Q&A 互动环节'],
    },
    {
      date: '2025.12',
      title: '年度项目展示日',
      desc: '成员展示年度技术成果，评选最佳项目与最佳新人。回顾一年成长，展望未来发展。',
      status: '筹备中',
      color: '#c77dba',
      details: ['项目成果展示', '最佳项目评选', '最佳新人奖', '年度总结'],
    },
  ];

  /** 往期活动回顾 */
  const pastEvents = [
    { date: '2024.10', title: '校园黑客松 3.0', participants: '120+' },
    { date: '2024.05', title: 'ACM 校赛', participants: '200+' },
    { date: '2024.03', title: '开源之春 Tech Talk', participants: '150+' },
    { date: '2023.12', title: '年度项目展示日', participants: '180+' },
  ];

  return (
    <main className="relative pt-24 pb-36 px-6">
      <div className="noise-overlay" />
      
      {/* Hero */}
      <section className="max-w-4xl mx-auto text-center mb-20">
        <div className="inline-block mb-4">
          <span className="tag-badge text-[#e88565] border-[#e88565]/30 bg-[#e88565]/5">
            EVENTS
          </span>
        </div>
        <h1 className="text-[clamp(36px,6vw,56px)] font-bold tracking-tight mb-6">
          精彩<span className="gradient-text">活动</span>
        </h1>
        <p className="text-[#a0a0a8] text-[17px] leading-relaxed max-w-2xl mx-auto">
          从技术培训到竞赛备战，从黑客松到分享会，全年不间断的成长节奏。
        </p>
      </section>

      {/* Upcoming Events */}
      <section className="max-w-6xl mx-auto mb-24">
        <h2 className="text-[22px] font-semibold mb-8 flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-[#d4a574] animate-pulse" />
          即将举办
        </h2>
        <div className="space-y-5">
          {events.map((event) => (
            <div
              key={event.title}
              className="card-hover p-8 rounded-2xl border border-white/[0.06] bg-[#1a1a1f]/30"
            >
              <div className="flex flex-col lg:flex-row lg:items-start gap-6">
                <div className="flex-shrink-0 lg:w-28">
                  <div
                    className="text-[15px] font-mono font-medium"
                    style={{ color: event.color }}
                  >
                    {event.date}
                  </div>
                  <span
                    className="inline-block mt-2 text-[11px] px-2.5 py-1 rounded-full border"
                    style={{
                      color: event.color,
                      backgroundColor: `${event.color}15`,
                      borderColor: `${event.color}30`,
                    }}
                  >
                    {event.status}
                  </span>
                </div>
                <div className="flex-1">
                  <h3 className="text-[20px] font-semibold mb-3">
                    {event.title}
                  </h3>
                  <p className="text-[14px] text-[#a0a0a8] leading-relaxed mb-4">
                    {event.desc}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {event.details.map((detail) => (
                      <span
                        key={detail}
                        className="text-[11px] px-3 py-1.5 rounded-full border border-white/[0.08] text-[#a0a0a8] bg-white/[0.02]"
                      >
                        {detail}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Past Events */}
      <section className="max-w-6xl mx-auto">
        <h2 className="text-[22px] font-semibold mb-8 text-[#a0a0a8]">
          往期精彩
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {pastEvents.map((event) => (
            <div
              key={event.title}
              className="p-5 rounded-xl border border-white/[0.06] bg-[#1a1a1f]/30"
            >
              <div className="text-[12px] font-mono text-[#a0a0a8] mb-2">
                {event.date}
              </div>
              <div className="text-[14px] font-medium mb-1">{event.title}</div>
              <div className="text-[12px] text-[#a0a0a8]">
                {event.participants} 参与
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
