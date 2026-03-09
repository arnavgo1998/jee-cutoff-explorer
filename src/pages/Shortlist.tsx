import { useQueryStore } from '../store/queryStore';
import { Link } from 'react-router-dom';
import { exportToPdf } from '../utils/pdf';

export function ShortlistPage() {
  const { shortlist, toggleShortlist, results, query } = useQueryStore();

  const handleExport = () => {
    exportToPdf(results, query.rank);
  };

  if (shortlist.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-text mb-3">Your Shortlist</h1>
        <p className="text-muted text-sm mb-8">Save colleges from search results to compare and plan your preferences</p>
        <div className="border border-dashed border-border rounded-xl py-12 text-muted text-sm">
          No colleges shortlisted yet.<br />Click ☆ on any result card to add it here.
        </div>
        <Link
          to="/"
          className="inline-block mt-6 bg-accent hover:bg-accent/90 text-white font-medium py-2.5 px-6 rounded-xl transition-colors text-sm"
        >
          Search Colleges
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text">Your Shortlist</h1>
          <p className="text-sm text-muted mt-1">{shortlist.length} colleges saved</p>
        </div>
        <button
          onClick={handleExport}
          className="bg-surface border border-border hover:border-accent text-text text-xs font-medium py-2 px-4 rounded-lg transition-colors"
        >
          Export PDF
        </button>
      </div>

      <div className="space-y-3">
        {shortlist.map((key, idx) => {
          const [inst, prog] = key.split(':');
          return (
            <div key={key} className="bg-surface border border-border rounded-xl p-4 flex items-center justify-between group hover:border-accent/40 transition-colors">
              <div className="flex items-center gap-4">
                <span className="text-xs text-muted font-mono w-5">{idx + 1}</span>
                <div>
                  <div className="font-medium text-text text-sm">{inst}</div>
                  <div className="text-xs text-muted mt-0.5">{prog?.toUpperCase()}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  to={`/institute/${inst}`}
                  className="text-xs text-muted hover:text-accent transition-colors"
                >
                  View →
                </Link>
                <button
                  onClick={() => toggleShortlist(key)}
                  className="text-xs text-muted hover:text-reach transition-colors"
                >
                  Remove
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 p-4 bg-surface border border-border rounded-xl">
        <p className="text-xs text-muted">
          Tip: You can reorder your preference list during JoSAA counselling. These colleges are sorted by the order you added them.
        </p>
      </div>
    </div>
  );
}
