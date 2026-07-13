/**
 * @file 全局页脚
 *
 * 展示 Logo、版权信息与导航链接（关于/方向/活动/加入）。
 */
import Link from 'next/link';
import Image from 'next/image';

/** 全局页脚组件 */
export function Footer() {
  return (
    <footer className="border-t border-white/[0.06] py-14 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg overflow-hidden">
              <Image
                src="/logo.png"
                alt="计算机协会 Logo"
                width={28}
                height={28}
                className="w-full h-full object-cover"
              />
            </div>
            <span className="text-[13px] text-[#a0a0a8]">
              计算机协会 &copy; {new Date().getFullYear()}
            </span>
          </div>

          <div className="flex items-center gap-8">
            <Link
              href="/about"
              className="text-[12px] text-[#a0a0a8] hover:text-[#f0f0f0] transition-colors duration-300"
            >
              关于我们
            </Link>
            <Link
              href="/directions"
              className="text-[12px] text-[#a0a0a8] hover:text-[#f0f0f0] transition-colors duration-300"
            >
              技术方向
            </Link>
            <Link
              href="/events"
              className="text-[12px] text-[#a0a0a8] hover:text-[#f0f0f0] transition-colors duration-300"
            >
              活动
            </Link>
            <Link
              href="/join"
              className="text-[12px] text-[#a0a0a8] hover:text-[#f0f0f0] transition-colors duration-300"
            >
              加入我们
            </Link>
          </div>
        </div>

        <div className="mt-10 text-center">
          <p className="text-[11px] text-[#666670] tracking-wide">
            Made with passion by Computer Association
          </p>
        </div>
      </div>
    </footer>
  );
}
