import type { ReactNode } from "react";

/** The deep green band that opens every page below the header. */
export function Masthead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="deep">
      <div className="wrap grid gap-5 pt-8 pb-12 sm:pt-14 sm:pb-16">
        <h1 className="max-w-[22ch] font-head text-[clamp(34px,5.2vw,64px)] leading-[1.06] font-semibold tracking-[-0.025em] text-balance">
          {title}
        </h1>
        {children}
      </div>
    </div>
  );
}
