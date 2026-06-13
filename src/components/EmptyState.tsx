export default function EmptyState() {
  return (
    <div className="rounded-xl border border-dashed border-stone-200 px-6 py-12 text-center">
      <p className="text-stone-600">Nothing needs your attention right now.</p>
      <p className="mt-1 text-sm text-stone-400">
        Your saves are waiting quietly. They’ll come back when the moment’s right.
      </p>
    </div>
  );
}
