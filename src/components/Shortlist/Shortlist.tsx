import { useQueryStore } from '../../store/queryStore';

export function ShortlistWidget() {
  const { shortlist, toggleShortlist } = useQueryStore();

  if (shortlist.length === 0) return null;

  return (
    <div className="bg-surface border border-border rounded-xl p-4">
      <div className="text-sm font-medium text-text mb-3">
        Shortlist ({shortlist.length})
      </div>
      <div className="space-y-2">
        {shortlist.slice(0, 5).map(key => {
          const [inst, prog] = key.split(':');
          return (
            <div key={key} className="flex items-center justify-between">
              <div>
                <span className="text-xs text-text">{inst}</span>
                <span className="text-xs text-muted ml-1">· {prog?.toUpperCase()}</span>
              </div>
              <button
                onClick={() => toggleShortlist(key)}
                className="text-xs text-muted hover:text-reach transition-colors"
              >
                ×
              </button>
            </div>
          );
        })}
        {shortlist.length > 5 && (
          <p className="text-xs text-muted">+{shortlist.length - 5} more</p>
        )}
      </div>
    </div>
  );
}
