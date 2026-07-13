/**
 * @file 关于我们页面（/about）
 *
 * 展示社团故事、核心理念与三大特色（技术驱动、开放社区、成果导向）。
 */
export const metadata = {
  title: '关于我们',
  description: '了解计算机协会的故事、理念与特色。',
};

/** 关于我们页面组件 */
export default function AboutPage() {
  return (
    <main className="relative pt-24 pb-36 px-6">
      <div className="noise-overlay" />
      
      {/* Hero */}
      <section className="max-w-4xl mx-auto text-center mb-20">
        <div className="inline-block mb-4">
          <span className="tag-badge text-[#d4a574] border-[#d4a574]/30 bg-[#d4a574]/5">
            ABOUT US
          </span>
        </div>
        <h1 className="text-[clamp(36px,6vw,56px)] font-bold tracking-tight mb-6">
          关于<span className="gradient-text">我们</span>
        </h1>
        <p className="text-[#a0a0a8] text-[17px] leading-relaxed max-w-2xl mx-auto">
          计算机协会成立于 2017 年，是校内最具影响力的技术社团之一。
          我们致力于营造一个开放、自由、专注技术成长的社区氛围。
        </p>
      </section>

      {/* Story */}
      <section className="max-w-3xl mx-auto mb-24">
        <div className="p-8 rounded-2xl border border-white/[0.06] bg-[#1a1a1f]/50 backdrop-blur-sm">
          <h2 className="text-[22px] font-semibold mb-4">我们的故事</h2>
          <div className="space-y-4 text-[15px] text-[#a0a0a8] leading-relaxed">
            <p>
              八年前，一群对编程充满热情的学生聚在一起，创立了这个小小的技术社区。
              从最初十几人的小团体，到如今两百多人的活跃社团，我们始终保持着创立之初的初心——
              让每一个对技术感兴趣的人，都能找到属于自己的位置。
            </p>
            <p>
              我们相信，技术不应该只是少数人的专利。无论你是计算机专业还是其他专业，
              无论你是编程老手还是完全零基础，只要你对技术怀有好奇与热情，这里就有你的舞台。
            </p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto">
        <h2 className="text-[28px] font-bold text-center mb-12">
          我们的<span className="gradient-text">特色</span>
        </h2>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              icon: (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="16 18 22 12 16 6" />
                  <polyline points="8 6 2 12 8 18" />
                </svg>
              ),
              title: '技术驱动',
              desc: '以实际项目为核心，在实践中掌握前沿技术栈，从 Web 开发到人工智能，从系统编程到开源贡献。',
              color: '#d4a574',
            },
            {
              icon: (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              ),
              title: '开放社区',
              desc: '不论专业年级，只要你对技术怀有热情，这里就有你的位置。我们崇尚分享、协作与共同成长。',
              color: '#5bc9c5',
            },
            {
              icon: (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              ),
              title: '成果导向',
              desc: '成员在 ACM/ICPC、蓝桥杯、黑客松等竞赛中屡获佳绩，多个项目在校内外产生实际影响力。',
              color: '#c77dba',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="card-hover p-8 rounded-2xl border border-white/[0.06] bg-[#1a1a1f]/50 backdrop-blur-sm relative overflow-hidden group"
            >
              <div
                className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-0 group-hover:opacity-10 transition-opacity duration-500"
                style={{ background: item.color, filter: 'blur(50px)' }}
              />
              <div className="relative">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center mb-6 transition-transform duration-300 group-hover:scale-110"
                  style={{
                    backgroundColor: `${item.color}15`,
                    color: item.color,
                    border: `1px solid ${item.color}30`,
                  }}
                >
                  {item.icon}
                </div>
                <h3 className="text-[18px] font-semibold mb-3">{item.title}</h3>
                <p className="text-[14px] text-[#a0a0a8] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
