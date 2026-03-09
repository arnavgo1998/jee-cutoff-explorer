#!/usr/bin/env python3
"""
Build rank index from per-institute cutoff files.
Run this after parse_josaa.py to rebuild just the rank index.

Usage:
    python scripts/build_rank_index.py --data public/data/
"""

import json
import argparse
from pathlib import Path
from collections import defaultdict


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--data', default='public/data/', help='Data directory')
    args = parser.parse_args()

    data_dir = Path(args.data)
    inst_dir = data_dir / 'cutoffs' / 'by-institute'
    rank_index_dir = data_dir / 'rank-index'
    rank_index_dir.mkdir(parents=True, exist_ok=True)

    combos = defaultdict(list)
    inst_files = list(inst_dir.glob('*.json'))

    print(f"Processing {len(inst_files)} institute files...")

    for inst_file in inst_files:
        inst_code = inst_file.stem
        with open(inst_file) as f:
            rows = json.load(f)

        for row in rows:
            key = (row['seat'], row['quota'], row['gen'], row['y'], row['r'])
            combos[key].append({
                'cr': row['cr'],
                'or': row['or'],
                'inst': inst_code,
                'prog': row['prog'],
            })

    print(f"Building {len(combos)} rank index files...")

    for (seat, quota, gen, year, round_num), rows in combos.items():
        rows_sorted = sorted(rows, key=lambda r: r['cr'])
        key = f"{seat}-{quota}-{gen}-{year}-r{round_num}".lower()
        out_file = rank_index_dir / f'{key}.json'
        with open(out_file, 'w') as f:
            json.dump({
                'meta': {'seat': seat, 'quota': quota, 'gen': gen, 'year': year, 'round': round_num},
                'rows': rows_sorted
            }, f, separators=(',', ':'))

    print(f"Done! Wrote {len(combos)} files to {rank_index_dir}")


if __name__ == '__main__':
    main()
