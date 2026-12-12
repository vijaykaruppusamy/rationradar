export default function Spinner({ label = 'Loading' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 p-10" role="status" aria-live="polite">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-700" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
