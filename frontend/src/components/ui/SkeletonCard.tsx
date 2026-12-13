export function SkeletonCard() {
  return (
    <div className="glass-card overflow-hidden rounded-3xl p-4">
      <div className="h-44 w-full animate-pulse rounded-2xl bg-slate-800/70" />
      <div className="mt-4 space-y-3 px-1">
        <div className="flex justify-between">
          <div className="h-5 w-24 animate-pulse rounded-full bg-slate-800" />
          <div className="h-5 w-20 animate-pulse rounded-md bg-slate-800" />
        </div>
        <div className="h-6 w-3/4 animate-pulse rounded-lg bg-slate-800" />
        <div className="h-4 w-1/2 animate-pulse rounded-lg bg-slate-800/80" />
        <div className="h-4 w-2/3 animate-pulse rounded-lg bg-slate-800/80" />
        <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-4">
          <div className="h-7 w-20 animate-pulse rounded-lg bg-slate-800" />
          <div className="h-10 w-32 animate-pulse rounded-xl bg-slate-800" />
        </div>
      </div>
    </div>
  );
}
