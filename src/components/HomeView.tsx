"use client";

import { Chessboard } from "react-chessboard";
import {
  Clock,
  Crown,
  MousePointerClick,
  Play,
  Sparkles,
  Timer,
  Trophy,
  Users,
  WifiOff,
} from "lucide-react";

const PREVIEW_FEN =
  "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4";

const RULES = [
  {
    icon: MousePointerClick,
    title: "Donani torting yoki bosing",
    text: "Donani surish uchun uni tortib qo’ying, yoki avval donani, keyin boradigan katakni bosing. Faqat ruxsat etilgan yurishlar belgilanadi.",
  },
  {
    icon: Timer,
    title: "Har bir o’yinchiga 10 daqiqa",
    text: "Oqning vaqti o’yin boshlanishi bilan yuradi. Yurish qilganingizdan keyin vaqt raqibga o’tadi. Vaqt tugasa — mag’lubiyat.",
  },
  {
    icon: Sparkles,
    title: "Barcha maxsus yurishlar",
    text: "Rokirovka, en passant va piyodaning farzinga aylanishi to’liq qo’llab-quvvatlanadi. Shoh, mot va pat avtomatik aniqlanadi.",
  },
  {
    icon: Trophy,
    title: "Mot, pat yoki vaqt",
    text: "Shoh mot qilsangiz yutasiz. Yurish imkoni qolmasa — pat va durang. Kimning vaqti birinchi tugasa, o’sha mag’lub bo’ladi.",
  },
];

const STEPS = [
  { num: "1", title: "O’yinni boshlang", text: "Tugmani bosing — taxta tayyor." },
  { num: "2", title: "Navbat bilan yuring", text: "Oq boshlaydi, keyin qora." },
  { num: "3", title: "G’olibni aniqlang", text: "Mot qiling yoki vaqtni yutib oling." },
];

export default function HomeView({ onStart }: { onStart: () => void }) {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#131110]">
      {/* Background glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(900px 500px at 15% -10%, rgba(217,164,65,0.14), transparent 60%), radial-gradient(800px 500px at 90% 110%, rgba(120,160,80,0.10), transparent 60%)",
        }}
      />

      <div className="relative mx-auto w-full max-w-6xl px-5 pb-16 sm:px-8">
        {/* Header */}
        <header className="flex items-center justify-between py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-amber-600 text-[#1a1409] shadow-lg shadow-amber-900/40">
              <Crown className="h-6 w-6" strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-lg font-bold leading-tight tracking-tight text-stone-50">
                Shaxmat
              </p>
              <p className="text-xs leading-tight text-stone-400">
                Ikki o’yinchi · bitta qurilma
              </p>
            </div>
          </div>
          <button
            onClick={onStart}
            className="hidden items-center gap-2 rounded-full bg-amber-500 px-5 py-2.5 text-sm font-semibold text-[#1a1409] shadow-lg shadow-amber-900/30 transition hover:bg-amber-400 active:scale-95 sm:inline-flex"
          >
            <Play className="h-4 w-4" fill="currentColor" />
            O’yinni boshlash
          </button>
        </header>

        {/* Hero */}
        <section className="grid items-center gap-10 pt-6 lg:grid-cols-2 lg:gap-14 lg:pt-10">
          <div className="animate-fade-up text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-stone-300">
              <Users className="h-3.5 w-3.5 text-amber-400" />
              2 o’yinchi
              <span className="text-stone-600">·</span>
              <Clock className="h-3.5 w-3.5 text-amber-400" />
              10:00 taymer
              <span className="text-stone-600">·</span>
              <WifiOff className="h-3.5 w-3.5 text-amber-400" />
              Ro’yxatsiz
            </span>

            <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-stone-50 sm:text-5xl xl:text-6xl">
              Do’stingiz bilan
              <br />
              <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-amber-600 bg-clip-text text-transparent">
                shaxmat o’ynang
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-stone-400 lg:mx-0">
              Bitta telefonda yoki kompyuterda navbat bilan yuring. To’liq
              shaxmat qoidalari, aniq taymer va chiroyli taxta — hech qanday
              ro’yxatdan o’tishsiz, darhol o’yinga kiring.
            </p>

            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <button
                onClick={onStart}
                className="inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-b from-amber-400 to-amber-600 px-8 py-4 text-base font-bold text-[#1a1409] shadow-xl shadow-amber-950/50 transition hover:brightness-110 active:scale-[0.97] sm:w-auto"
              >
                <Play className="h-5 w-5" fill="currentColor" />
                O’yinni boshlash
              </button>
              <div className="flex items-center gap-2 text-sm text-stone-400">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg text-stone-900 shadow">
                  ♔
                </span>
                Oq birinchi yuradi
              </div>
            </div>

            {/* Steps */}
            <ol className="mt-10 grid grid-cols-3 gap-3 text-left">
              {STEPS.map((s) => (
                <li
                  key={s.num}
                  className="rounded-2xl border border-white/8 bg-white/[0.04] p-3.5 sm:p-4"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-500/15 text-xs font-bold text-amber-400">
                    {s.num}
                  </span>
                  <p className="mt-2.5 text-[13px] font-semibold text-stone-100 sm:text-sm">
                    {s.title}
                  </p>
                  <p className="mt-1 hidden text-xs leading-relaxed text-stone-500 sm:block">
                    {s.text}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          {/* Preview board */}
          <div className="animate-fade-up mx-auto w-full max-w-[540px] [animation-delay:120ms]">
            <div className="relative rounded-[28px] border border-white/10 bg-white/[0.04] p-3 shadow-2xl shadow-black/60 backdrop-blur sm:p-4">
              <div
                aria-hidden
                className="absolute -inset-6 -z-10 rounded-[40px] bg-amber-500/10 blur-2xl"
              />
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-800 text-lg text-stone-200 ring-1 ring-white/15">
                    ♚
                  </span>
                  <span className="text-sm font-semibold text-stone-200">
                    Qora o’yinchi
                  </span>
                </div>
                <span className="rounded-lg bg-black/40 px-2.5 py-1 font-mono text-sm font-semibold text-stone-300 ring-1 ring-white/10">
                  10:00
                </span>
              </div>

              <div className="aspect-square w-full overflow-hidden rounded-xl ring-1 ring-black/50">
                <Chessboard
                  options={{
                    position: PREVIEW_FEN,
                    allowDragging: false,
                    allowDrawingArrows: false,
                    boardOrientation: "white",
                    lightSquareStyle: { backgroundColor: "#EDD6B0" },
                    darkSquareStyle: { backgroundColor: "#B07D4F" },
                    showNotation: true,
                  }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-100 text-lg text-stone-900 ring-1 ring-black/10">
                    ♔
                  </span>
                  <span className="text-sm font-semibold text-stone-200">
                    Oq o’yinchi
                  </span>
                </div>
                <span className="rounded-lg bg-black/40 px-2.5 py-1 font-mono text-sm font-semibold text-stone-300 ring-1 ring-white/10">
                  10:00
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Rules */}
        <section className="pt-16 lg:pt-20">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-stone-50 sm:text-3xl">
              Qisqacha qoidalar
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-stone-400">
              Hammasi oddiy: donani torting yoki bosing. Taxta faqat to’g’ri
              yurishlarga ruxsat beradi, qolganini o’zi bloklaydi.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {RULES.map((rule) => (
              <article
                key={rule.title}
                className="group rounded-3xl border border-white/8 bg-white/[0.04] p-5 transition hover:border-amber-400/30 hover:bg-white/[0.06]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400 transition group-hover:scale-105">
                  <rule.icon className="h-5.5 w-5.5" />
                </div>
                <h3 className="mt-4 text-[15px] font-bold text-stone-100">
                  {rule.title}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-stone-400">
                  {rule.text}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mt-14 text-center">
          <button
            onClick={onStart}
            className="inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-b from-amber-400 to-amber-600 px-9 py-4 text-base font-bold text-[#1a1409] shadow-xl shadow-amber-950/50 transition hover:brightness-110 active:scale-[0.97]"
          >
            <Play className="h-5 w-5" fill="currentColor" />
            O’yinni boshlash — oqdan yuring
          </button>
          <p className="mt-4 text-xs text-stone-500">
            Ro’yxatdan o’tish kerak emas · Natijalar saqlanmaydi · Faqat shu qurilmada
          </p>
        </section>

        <footer className="mt-14 border-t border-white/8 pt-6 text-center text-xs text-stone-600">
          Shaxmat — ikki o’yinchi uchun · 10 daqiqalik taymer · To’liq qoidalar
        </footer>
      </div>
    </div>
  );
}
