import { useEffect, useState } from 'react';
import { RankForm } from '../components/RankForm/RankForm';
import { fetchJson } from '../utils/dataLoader';
import type { AppIndex } from '../types';

const STATS = [
  { label: 'Institutes', value: '750+' },
  { label: 'Programs', value: '4,000+' },
  { label: 'Years of Data', value: '2019–2024' },
  { label: 'Cutoff Rows', value: '6.5L+' },
];

export function Home() {
  const [_index, setIndex] = useState<AppIndex | null>(null);

  useEffect(() => {
    fetchJson<AppIndex>('/data/index.json').then(setIndex).catch(() => {});
  }, []);

  return (
    <div className="min-h-[calc(100vh-56px)] flex flex-col">
      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-16">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-accent/10 border border-accent/20 rounded-full px-4 py-1.5 text-xs text-accent font-medium mb-6">
            JoSAA 2019–2024 Data
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-text mb-4 leading-tight">
            Find Your College.<br />
            <span className="text-accent">Know Your Chances.</span>
          </h1>
          <p className="text-muted text-lg max-w-md mx-auto">
            Enter your JEE rank and category to instantly see which colleges you can get — with placement data and 6 years of cutoff trends.
          </p>
        </div>

        <RankForm />

        {/* Stats */}
        <div className="grid grid-cols-4 gap-6 mt-16 max-w-xl mx-auto w-full">
          {STATS.map(s => (
            <div key={s.label} className="text-center">
              <div className="text-xl font-bold text-text">{s.value}</div>
              <div className="text-xs text-muted mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* How it works */}
      <div className="border-t border-border px-4 py-12">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-center text-sm text-muted uppercase tracking-widest font-medium mb-8">How it works</h2>
          <div className="grid grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Enter your rank', desc: 'Add your JEE Main or Advanced rank and select your category' },
              { step: '02', title: 'See your options', desc: 'Instantly see Safe, Moderate, and Reach colleges with real cutoff data' },
              { step: '03', title: 'Make your decision', desc: 'Compare placements, fees, and trends. Build your preference list.' },
            ].map(item => (
              <div key={item.step}>
                <div className="text-xs font-mono text-accent mb-2">{item.step}</div>
                <div className="font-medium text-text text-sm mb-1">{item.title}</div>
                <div className="text-xs text-muted leading-relaxed">{item.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
