/**
 * @file 加入我们页面（/join）
 *
 * 展示入社条件（无门槛、面试轻松、即时成长）、报名流程（四步）与报名 CTA。
 */
import Link from 'next/link';

export const metadata = {
  title: '加入我们',
  description: '加入计算机协会，开启你的技术之旅。',
};

/** 加入我们页面组件 */
export default function JoinPage() {
  return (
    <main className="relative pt-24 pb-36 px-6">
      <div className="noise-overlay" />
      
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="glow-blob w-[600px] h-[600px] bg-[#d4a574] top-[20%] left-[30%] opacity-[0.06]" />
      </div>

      <div className="relative max-w-3xl mx-auto">
        {/* Hero */}
        <section className="text-center mb-16">
          <div className="inline-block mb-4">
            <span className="tag-badge text-[#c77dba] border-[#c77dba]/30 bg-[#c77dba]/5">
              JOIN US
            </span>
          </div>
          <h1 className="text-[clamp(36px,6vw,56px)] font-bold tracking-tight mb-6">
            加入<span className="gradient-text">我们</span>
          </h1>
          <p className="text-[#a0a0a8] text-[17px] leading-relaxed max-w-xl mx-auto">
            无论你是编程老手还是完全零基础，只要对技术充满好奇与热情，
            计算机协会都欢迎你。
          </p>
        </section>

        {/* Requirements */}
        <section className="mb-16">
          <h2 className="text-[20px] font-semibold text-center mb-8">
            入社条件
          </h2>
          <div className="grid sm:grid-cols-3 gap-5">
            {[
              { title: '无门槛', desc: '不限专业、不限年级', icon: '🎯' },
              { title: '面试轻松', desc: '聊聊兴趣与规划即可', icon: '💬' },
              { title: '即时成长', desc: '入社即入项目组实战', icon: '🚀' },
            ].map((item) => (
              <div
                key={item.title}
                className="p-6 rounded-xl border border-white/[0.06] bg-[#1a1a1f]/30 backdrop-blur-sm text-center"
              >
                <div className="text-[28px] mb-3">{item.icon}</div>
                <div className="text-[15px] font-semibold mb-2">{item.title}</div>
                <div className="text-[13px] text-[#a0a0a8]">{item.desc}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Process */}
        <section className="mb-16">
          <h2 className="text-[20px] font-semibold text-center mb-8">
            报名流程
          </h2>
          <div className="space-y-4">
            {[
              { step: '01', title: '填写报名表', desc: '扫码或点击按钮填写基本信息' },
              { step: '02', title: '参加见面会', desc: '了解社团文化，认识志同道合的伙伴' },
              { step: '03', title: '轻松面试', desc: '聊聊你的兴趣与规划，无需技术考核' },
              { step: '04', title: '正式入社', desc: '加入项目组，开始你的技术之旅' },
            ].map((item, index) => (
              <div
                key={item.step}
                className="flex items-start gap-5 p-5 rounded-xl border border-white/[0.06] bg-[#1a1a1f]/30"
              >
                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-[#d4a574]/20 to-[#e88565]/20 border border-[#d4a574]/30 flex items-center justify-center">
                  <span className="text-[12px] font-mono text-[#d4a574]">{item.step}</span>
                </div>
                <div className="flex-1">
                  <div className="text-[15px] font-semibold mb-1">{item.title}</div>
                  <div className="text-[13px] text-[#a0a0a8]">{item.desc}</div>
                </div>
                {index < 3 && (
                  <div className="hidden sm:block absolute left-[2.35rem] top-[4.5rem] w-[1px] h-4 bg-white/[0.06]" />
                )}
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="text-center">
          <div className="p-8 rounded-2xl border border-white/[0.06] bg-[#1a1a1f]/50 backdrop-blur-sm">
            <h2 className="text-[22px] font-semibold mb-4">
              准备好开始了吗？
            </h2>
            <p className="text-[14px] text-[#a0a0a8] mb-8">
              扫描下方二维码或点击按钮，立即报名加入计算机协会
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/login"
                className="btn-glow px-9 py-4 rounded-full bg-gradient-to-r from-[#d4a574] to-[#e88565] text-[#0f0f13] text-[15px] font-semibold hover:opacity-90 transition-all duration-300 shadow-xl shadow-[#d4a574]/20"
              >
                在线报名
              </Link>
              <Link
                href="#"
                className="px-9 py-4 rounded-full border border-white/[0.12] text-[#f0f0f0] text-[15px] hover:bg-white/[0.05] hover:border-white/[0.2] transition-all duration-300 backdrop-blur-sm"
              >
                联系我们
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
