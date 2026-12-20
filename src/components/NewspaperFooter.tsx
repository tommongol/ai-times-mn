import React from 'react';
import Link from 'next/link';
import { NAV_SECTIONS } from '@/data/types';
import { sectionPath } from '@/data/sections';
import { ShieldCheck, Mail } from 'lucide-react';

export const NewspaperFooter: React.FC = () => {
  return (
    <footer className="bg-black text-white border-t-4 border-black text-xs mt-16 font-mono">
      {/* Category Directory Bar */}
      <div className="border-b border-neutral-800 bg-neutral-950 py-5 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <nav aria-label="Булангууд (хөл)" className="flex flex-wrap items-center gap-6 text-xs uppercase tracking-wider font-bold">
            {NAV_SECTIONS.map((sec, idx) => (
              <Link
                key={sec.id}
                href={sectionPath(sec.id)}
                prefetch={false}
                className="hover:text-[#00FF66] cursor-pointer transition-colors"
              >
                {String(idx + 1).padStart(2, '0')} // {sec.name}
              </Link>
            ))}
          </nav>
          <div className="text-neutral-400 text-[11px]">
            THE AI & DEEP TECH JOURNAL // 24/7 EDITION
          </div>
        </div>
      </div>

      {/* Main WIRED Imprint */}
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Left: Brand & Editorial Charter */}
          <div className="md:col-span-8 space-y-4">
            <div className="flex items-baseline gap-2">
              <span className="text-black bg-[#00FF66] px-2 py-0.5 font-black text-lg self-center">
                AI
              </span>
              <span className="font-black text-3xl sm:text-4xl text-white uppercase tracking-tight">
                MONGOLIA
              </span>
              <span className="text-neutral-400 text-[11px] ml-3 hidden sm:inline">
                // ARTIFICIAL INTELLIGENCE JOURNAL
              </span>
            </div>

            {/* Editorial Charter Badge */}
            <div className="p-4 bg-neutral-900 border border-neutral-800 text-neutral-300 space-y-2 text-[11px] leading-relaxed">
              <div className="flex items-center gap-2 text-[#00FF66] font-bold text-xs uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-[#00FF66]" />
                <span>РЕДАКЦИЙН СТАНДАРТ</span>
              </div>
              <p>
                AI Mongolia бол хиймэл оюун, дэвшилтэт технологийн мэдээ, техникийн шинжилгээ, зах зээлийн судалгааг хүргэдэг мэргэшсэн цахим сэтгүүл. Манай редакц баталгаажсан өгөгдөл, албан ёсны судалгааны тайланд тулгуурлан нийтэлдэг.
              </p>
            </div>

            <div className="text-[11px] text-neutral-400 space-y-1">
              <p>
                <strong>Холбоо барих:</strong> <a href="mailto:hello@mongol.guru" className="hover:text-white underline">hello@mongol.guru</a>
              </p>
              <p>
                <strong>Хаяг:</strong> Улаанбаатар хот, Сүхбаатар дүүрэг, Мэдээлэл технологийн үндэсний төв 213 тоот
              </p>
              <p className="text-neutral-400 pt-2">
                © 2026 AI Mongolia. Нийтлэлээс иш татахдаа холбоосыг дурдана уу.
              </p>
            </div>
          </div>

          {/* Right: Quick Links & Contact */}
          <div className="md:col-span-4 flex flex-col justify-between border-t md:border-t-0 md:border-l border-neutral-800 md:pl-8 pt-6 md:pt-0 text-[11px]">
            <div className="space-y-6">
              <div>
                <div className="text-white font-bold mb-3 uppercase tracking-wider text-xs flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#00FF66]" />
                  <span>РЕДАКЦТАЙ ХОЛБОГДОХ</span>
                </div>
                <ul className="space-y-2 text-neutral-400">
                  <li>
                    • Мэдээ санал болгох, хамтран ажиллах:{' '}
                    <a href="mailto:hello@mongol.guru" className="hover:text-white underline">
                      hello@mongol.guru
                    </a>
                  </li>
                </ul>
              </div>

              <nav aria-label="Сайтын холбоос">
                <div className="text-white font-bold mb-3 uppercase tracking-wider text-xs">
                  ХОЛБООС
                </div>
                <ul className="space-y-2 text-neutral-400">
                  <li>
                    • <Link href="/zagvaruud" prefetch={false} className="hover:text-white underline">2026 AI загварын самбар</Link>
                  </li>
                  <li>
                    • <Link href="/tuhai" prefetch={false} className="hover:text-white underline">Бидний тухай</Link>
                  </li>
                  <li>
                    • <Link href="/tovhimol" prefetch={false} className="hover:text-white underline">Товхимол захиалах</Link>
                  </li>
                  <li>
                    • <a href="/rss.xml" className="hover:text-white underline">RSS</a>
                  </li>
                  <li>
                    • <Link href="/nuutslal" prefetch={false} className="hover:text-white underline">Нууцлалын бодлого</Link>
                  </li>
                </ul>
              </nav>
            </div>

            <div className="pt-6 text-[10px] text-neutral-400 font-mono">
              AI MONGOLIA // ARTIFICIAL INTELLIGENCE JOURNAL
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
