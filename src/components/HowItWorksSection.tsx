import { HOW_IT_WORKS_STEPS } from '../data/templates';

export function HowItWorksSection() {
  return (
    <section
      id="cara-pakai"
      className="bg-[#ebe3d2] border-b-2 border-[#1c1917] py-14 sm:py-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="font-mono text-xs sm:text-sm font-bold uppercase tracking-wider text-[#c84312]">
            PANDUAN MUDAH UNTUK SEMUA UMUR
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1c1917]">
            Cara Pemakaian di febyandev
          </h2>
          <p className="text-base text-[#44403c]">
            Cukup 4 langkah sederhana dari memilih template hingga menyimpan video
            Full HD 60fps langsung ke galeri HP atau laptop.
          </p>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {HOW_IT_WORKS_STEPS.map((step) => (
            <li
              key={step.number}
              className="retro-card p-5 sm:p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b-2 border-[#1c1917]/15 pb-3">
                  <span className="font-mono text-2xl sm:text-3xl font-extrabold text-[#c84312] tabular-nums">
                    {step.number}
                  </span>
                  <span className="font-mono text-xs uppercase font-bold text-[#57534e]">
                    LANGKAH {step.number}
                  </span>
                </div>
                <h3 className="font-display text-xl font-extrabold text-[#1c1917] leading-snug">
                  {step.title}
                </h3>
                <p className="text-sm sm:text-[15px] text-[#44403c] leading-relaxed">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
