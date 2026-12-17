import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { DesktopSideVisual } from "@/components/desktop-side-visual";

export default function ResetSuccessPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f8faf7] p-3 sm:p-4 lg:p-5">
      <div className="flex w-full max-w-5xl flex-col overflow-hidden rounded-[2rem] border border-[#e6eee9] bg-white shadow-[0_24px_60px_rgba(20,92,70,0.10),0_4px_16px_rgba(20,92,70,0.05)] sm:rounded-[2.25rem] lg:min-h-[520px] lg:flex-row">
        <div className="relative hidden items-center justify-center border-r border-[#e6eee9] bg-gradient-to-br from-[#f0f9f4] to-[#e4f2e9] lg:flex lg:w-1/2">
          <DesktopSideVisual
            src="/auth/login-bg.png"
            alt="Kata sandi berhasil diperbarui"
          />
        </div>

        <div className="flex flex-col items-center justify-center bg-white p-6 sm:p-8 lg:w-1/2 lg:px-10 lg:py-8">
          <div className="flex w-full max-w-[320px] flex-col items-center gap-6 text-center">
            <div className="success-scale relative flex items-center justify-center">
              <div className="absolute h-28 w-28 rounded-full bg-[radial-gradient(circle,rgba(41,154,69,0.15)_0%,rgba(41,154,69,0)_70%)]" />
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[radial-gradient(circle_at_40%_35%,#eef8f2,#d4edda)]">
                <div className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-[#145c46] shadow-[0_8px_24px_rgba(20,92,70,0.35)]">
                  <Check className="h-7 w-7 stroke-[3px] text-white" />
                </div>
              </div>
            </div>

            <div className="success-fade-up space-y-3">
              <h1 className="text-[2rem] font-bold leading-none tracking-tight text-[#10231d]">
                Berhasil!
              </h1>
              <p className="text-sm font-medium leading-relaxed text-[#36544a]">
                Kata sandi Anda telah berhasil diperbarui. Anda sekarang dapat masuk dengan kata sandi baru.
              </p>
            </div>

            <div className="success-fade w-full">
              <Link
                href="/"
                className="group flex h-12 w-full items-center justify-center gap-2.5 rounded-[14px] bg-[#145c46] text-sm font-semibold tracking-wide text-white shadow-[0_8px_24px_rgba(20,92,70,0.25)] transition-all duration-200 hover:bg-[#0f4a37] active:scale-[0.98] lg:h-11"
              >
                Masuk ke Akun
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
