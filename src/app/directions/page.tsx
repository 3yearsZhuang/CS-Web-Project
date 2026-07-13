/**
 * @file 技术方向页面（/directions）
 *
 * 展示六大技术方向（Web 开发、算法竞赛、人工智能、系统与安全、开源贡献、创意编程），
 * 每个方向含标签、简介与涵盖主题列表。
 */
export const metadata = {
  title: '技术方向',
  description: '探索计算机协会的六大技术方向。',
};

/** 技术方向页面组件 */
export default function DirectionsPage() {
  /** 六大技术方向数据 */
  const directions = [
    {
      name: 'Web 开发',
      tag: 'Frontend & Backend',
      desc: 'React / Next.js / Node.js，构建现代 Web 应用与全栈项目。从前端框架到后端架构，从数据库设计到部署运维，全方位掌握 Web 开发技能。',
      color: '#d4a574',
      topics: ['React / Next.js', 'Node.js / Express', '数据库设计', 'RESTful API', '云部署'],
    },
    {
      name: '算法竞赛',
      tag: 'ACM / ICPC',
      desc: '数据结构与算法训练，备战各类程序设计竞赛。系统学习算法思维，提升编程能力与问题解决能力。',
      color: '#5bc9c5',
      topics: ['数据结构', '动态规划', '图论算法', '数学建模', '竞赛训练'],
    },
    {
      name: '人工智能',
      tag: 'ML & Deep Learning',
      desc: '机器学习、深度学习、NLP 与计算机视觉方向探索。紧跟 AI 前沿技术，参与实际项目研发。',
      color: '#e88565',
      topics: ['机器学习', '深度学习', '自然语言处理', '计算机视觉', 'PyTorch / TensorFlow'],
    },
    {
      name: '系统与安全',
      tag: 'OS & Security',
      desc: '操作系统原理、网络安全、CTF 夺旗赛研究。深入理解计算机系统，掌握安全防护技能。',
      color: '#c77dba',
      topics: ['操作系统', '网络安全', '逆向工程', 'CTF 竞赛', '密码学'],
    },
    {
      name: '开源贡献',
      tag: 'Open Source',
      desc: '参与开源项目，学习 Git 工作流与社区协作规范。为开源世界贡献代码，积累实战经验。',
      color: '#8b9dc3',
      topics: ['Git 工作流', '代码审查', '社区协作', '文档编写', '项目维护'],
    },
    {
      name: '创意编程',
      tag: 'Creative Coding',
      desc: '游戏开发、交互设计、生成艺术与硬件编程。将技术与艺术结合，创造有趣的交互体验。',
      color: '#a78bfa',
      topics: ['游戏开发', '交互设计', '生成艺术', 'Arduino / 树莓派', 'WebGL / Three.js'],
    },
  ];

  return (
    <main className="relative pt-24 pb-36 px-6">
      <div className="noise-overlay" />
      
      {/* Hero */}
      <section className="max-w-4xl mx-auto text-center mb-20">
        <div className="inline-block mb-4">
          <span className="tag-badge text-[#5bc9c5] border-[#5bc9c5]/30 bg-[#5bc9c5]/5">
            DIRECTIONS
          </span>
        </div>
        <h1 className="text-[clamp(36px,6vw,56px)] font-bold tracking-tight mb-6">
          技术<span className="gradient-text">方向</span>
        </h1>
        <p className="text-[#a0a0a8] text-[17px] leading-relaxed max-w-2xl mx-auto">
          覆盖主流技术领域，每个方向都有资深成员带领，提供学习路径与实战机会。
        </p>
      </section>

      {/* Directions Grid */}
      <section className="max-w-6xl mx-auto">
        <div className="grid md:grid-cols-2 gap-6">
          {directions.map((d) => (
            <div
              key={d.name}
              className="card-hover group p-8 rounded-2xl border border-white/[0.06] bg-[#1a1a1f]/30 relative overflow-hidden"
            >
              <div
                className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-0 group-hover:opacity-10 transition-opacity duration-500"
                style={{ background: d.color, filter: 'blur(50px)' }}
              />
              <div className="relative">
                <span
                  className="tag-badge inline-block mb-5"
                  style={{
                    color: d.color,
                    backgroundColor: `${d.color}10`,
                    borderColor: `${d.color}25`,
                  }}
                >
                  {d.tag}
                </span>
                <h3 className="text-[22px] font-semibold mb-4">{d.name}</h3>
                <p className="text-[14px] text-[#a0a0a8] leading-relaxed mb-6">
                  {d.desc}
                </p>
                <div className="flex flex-wrap gap-2">
                  {d.topics.map((topic) => (
                    <span
                      key={topic}
                      className="text-[11px] px-3 py-1.5 rounded-full border border-white/[0.08] text-[#a0a0a8] bg-white/[0.02]"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
