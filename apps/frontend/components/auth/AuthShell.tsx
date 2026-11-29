import type { ReactNode } from "react";
import Image from "next/image";
import { Activity, Cloud, Database, ShieldCheck } from "lucide-react";

type AuthShellProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
};

const highlights = [
  { icon: Cloud, label: "Gérez vos ressources cloud" },
  { icon: Activity, label: "Surveillez vos performances en temps réel" },
  { icon: ShieldCheck, label: "Protégez votre infrastructure" },
];

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <main className="auth-page min-h-screen px-4 py-5 lg:p-8">
      <div className="mx-auto grid min-h-[calc(100vh-2.5rem)] max-w-[1536px] overflow-hidden rounded-[2rem] border border-white/10 bg-[#061a3c]/85 shadow-2xl shadow-blue-950/40 lg:grid-cols-[1.05fr_0.95fr]">
        <aside className="auth-brand relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col xl:p-16">
          <div className="auth-orb auth-orb-one" />
          <div className="auth-orb auth-orb-two" />
          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <span className="grid size-14 place-items-center rounded-2xl border border-white/30 bg-white/10 shadow-lg backdrop-blur-sm">
                <Cloud className="size-8 text-white" strokeWidth={2.25} />
              </span>
              <div className="leading-none">
                <p className="text-3xl font-bold tracking-tight">Cloud<span className="text-orange-400">Ops</span></p>
                <p className="mt-1 text-xl font-light text-blue-100">Manager</p>
              </div>
            </div>

            <div className="mt-20 max-w-lg">
              <h1 className="text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
                Gérez. Surveillez. <span className="text-orange-400">Évoluez.</span>
              </h1>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-blue-100/85">
                Votre plateforme tout-en-un de gestion d&apos;infrastructure cloud.
              </p>
            </div>

            <ul className="mt-12 space-y-4">
              {highlights.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-4 text-base text-blue-50/90">
                  <span className="grid size-11 place-items-center rounded-xl border border-blue-300/25 bg-blue-500/25 text-sky-200 shadow-lg shadow-blue-950/20">
                    <Icon className="size-5" />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </div>

          <div className="auth-infrastructure relative z-10 mt-auto h-64">
            <div className="auth-cloud-mark"><Cloud className="size-20" strokeWidth={1.5} /></div>
            <div className="auth-server auth-server-one"><span /><span /><span /></div>
            <div className="auth-server auth-server-two"><span /><span /><span /></div>
            <div className="auth-node auth-node-left"><Activity className="size-7" /></div>
            <div className="auth-node auth-node-right"><Database className="size-7" /></div>
            <div className="auth-platform" />
          </div>
        </aside>

        <section className="flex items-center justify-center bg-slate-50/98 px-5 py-10 sm:px-10 lg:px-14 xl:px-20">
          <div className="w-full max-w-[34rem]">
            <div className="mb-9">
              <div className="mb-6 flex justify-center">
                <Image
                  src="/cloudops-manager-logo-removebg-preview.png"
                  alt="CloudOps Manager"
                  width={2472}
                  height={1000}
                  priority
                  className="h-auto w-72 object-contain sm:w-80"
                />
              </div>
              <div className="text-center">
              <h2 className="text-3xl font-bold tracking-tight text-slate-950">{title}</h2>
              <p className="mt-3 text-base text-slate-500">{subtitle}</p>
              </div>
            </div>
            {children}
            <div className="mt-8 border-t border-slate-200 pt-6 text-center text-sm text-slate-500">{footer}</div>
          </div>
        </section>
      </div>
    </main>
  );
}
