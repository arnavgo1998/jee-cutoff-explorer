#!/usr/bin/env python3
"""
Parse JoSAA cutoff data (CSV or Excel) into the JSON format used by the app.

Accepts two input formats:
  1. Scraped CSVs from scrape_josaa.py  (data/raw/josaa_{year}_r{round}.csv)
  2. Kaggle Excel files                 (data/raw/kaggle_josaa.xlsx or similar)

Both formats have the same columns:
  Institute | Academic Program Name | Quota | Seat Type | Gender | Opening Rank | Closing Rank

Output (in public/data/):
  index.json                         ← institute list + program list
  cutoffs/by-institute/{code}.json   ← per-institute cutoff rows
  rank-index/{key}.json              ← sorted rank lookup tables

Usage:
    python scripts/parse_josaa.py
    python scripts/parse_josaa.py --input data/raw --output public/data
    python scripts/parse_josaa.py --input data/raw --rounds 6   # only final rounds
"""

import json
import re
import argparse
import unicodedata
from pathlib import Path
from collections import defaultdict

try:
    import pandas as pd
except ImportError:
    print("Install dependencies: pip install pandas openpyxl")
    exit(1)

# ── Program normalisation ──────────────────────────────────────────────────────

# Map (substring of lowercased program name) → slug
PROGRAM_MAP = [
    ("computer science and engineering",            "cse"),
    ("computer science & engineering",              "cse"),
    ("computer science",                            "cse"),
    ("information technology",                      "it"),
    ("electrical engineering",                      "ee"),
    ("electronics and communication",               "ece"),
    ("electronics & communication",                 "ece"),
    ("mechanical engineering",                      "me"),
    ("civil engineering",                           "ce"),
    ("chemical engineering",                        "ch"),
    ("engineering physics",                         "ep"),
    ("mathematics and computing",                   "mac"),
    ("mathematics & computing",                     "mac"),
    ("engineering science",                         "es"),
    ("metallurgical and materials",                 "mme"),
    ("metallurgical & materials",                   "mme"),
    ("aerospace engineering",                       "ae"),
    ("biotechnology and biochemical",               "bbt"),
    ("biotechnology",                               "bt"),
    ("production and industrial",                   "pi"),
    ("industrial and systems",                      "ise"),
    ("mining engineering",                          "min"),
    ("ocean engineering",                           "oe"),
    ("naval architecture",                          "na"),
    ("architecture",                                "arch"),
    ("planning",                                    "plan"),
    ("geology",                                     "geo"),
    ("geophysical technology",                      "gpt"),
    ("engineering and computational mechanics",     "ecm"),
    ("materials science",                           "ms"),
    ("ceramic",                                     "cer"),
    ("textile",                                     "tex"),
    ("polymer science",                             "pol"),
    ("rubber technology",                           "rub"),
    ("instrumentation",                             "inst"),
    ("physics",                                     "ph"),
    ("chemistry",                                   "cy"),
    ("mathematics",                                 "ma"),
    ("statistics",                                  "stat"),
    ("economics",                                   "eco"),
    ("biological sciences",                         "bio"),
    ("biosciences",                                 "bio"),
    ("data science",                                "ds"),
    ("artificial intelligence",                     "ai"),
    ("energy",                                      "en"),
    ("environmental",                               "env"),
]

PROGRAM_LABELS = {slug: label.title() for label, slug in PROGRAM_MAP}
# Override with better labels
PROGRAM_LABELS.update({
    "cse":  "Computer Science & Engineering",
    "it":   "Information Technology",
    "ee":   "Electrical Engineering",
    "ece":  "Electronics & Communication Engg",
    "me":   "Mechanical Engineering",
    "ce":   "Civil Engineering",
    "ch":   "Chemical Engineering",
    "ep":   "Engineering Physics",
    "mac":  "Mathematics & Computing",
    "mme":  "Metallurgical & Materials Engg",
    "ae":   "Aerospace Engineering",
    "bt":   "Biotechnology",
    "pi":   "Production & Industrial Engg",
    "min":  "Mining Engineering",
    "arch": "Architecture",
    "ds":   "Data Science & AI",
    "ai":   "Artificial Intelligence",
})

def normalize_program(raw: str) -> tuple[str, str]:
    """Return (slug, short_label) for a raw program name."""
    clean = re.sub(r"\s*\(.*?\)", "", str(raw)).strip()
    lower = clean.lower()
    for substr, slug in PROGRAM_MAP:
        if substr in lower:
            return slug, PROGRAM_LABELS.get(slug, clean)
    # Fallback: acronym from capitalised words
    words = re.sub(r"[^a-zA-Z ]", "", clean).split()
    slug = "".join(w[0].lower() for w in words if w)[:6] or "unk"
    return slug, clean


# ── Institute normalisation ────────────────────────────────────────────────────

# Detect institute type from name
def detect_type(name: str) -> str:
    n = name.lower()
    if "indian institute of technology" in n:
        return "IIT"
    if "national institute of technology" in n or n.startswith("nit "):
        return "NIT"
    if "indian institute of information technology" in n or "iiit" in n:
        return "IIIT"
    return "GFTI"

def name_to_code(name: str) -> str:
    """Generate a short stable slug from an institute name."""
    n = name.strip()
    # IITs
    m = re.search(r"indian institute of technology[,\s]+(\w+)", n, re.I)
    if m:
        return f"iit-{m.group(1).lower()}"
    # NITs
    m = re.search(r"national institute of technology[,\s]+(\w+)", n, re.I)
    if m:
        return f"nit-{m.group(1).lower()}"
    # IIITs
    m = re.search(r"indian institute of information technology[,\s]+(\w+)", n, re.I)
    if m:
        return f"iiit-{m.group(1).lower()}"
    # Generic: strip common words, take first 3 meaningful tokens
    stop = {"of", "and", "&", "the", "at", "in", "for"}
    tokens = [t.lower() for t in re.split(r"[\s,()]+", n) if t and t.lower() not in stop]
    return "-".join(tokens[:4])

# Known states for major institutes (used for CGST/IGST routing in future)
STATE_HINTS = {
    "bombay":        "Maharashtra",
    "delhi":         "Delhi",
    "madras":        "Tamil Nadu",
    "chennai":       "Tamil Nadu",
    "kharagpur":     "West Bengal",
    "kanpur":        "Uttar Pradesh",
    "roorkee":       "Uttarakhand",
    "guwahati":      "Assam",
    "hyderabad":     "Telangana",
    "bhubaneswar":   "Odisha",
    "gandhinagar":   "Gujarat",
    "jodhpur":       "Rajasthan",
    "mandi":         "Himachal Pradesh",
    "palakkad":      "Kerala",
    "patna":         "Bihar",
    "ropar":         "Punjab",
    "tirupati":      "Andhra Pradesh",
    "varanasi":      "Uttar Pradesh",
    "bhilai":        "Chhattisgarh",
    "dharwad":       "Karnataka",
    "jammu":         "Jammu & Kashmir",
    "indore":        "Madhya Pradesh",
    "tiruchirappalli": "Tamil Nadu",
    "trichy":        "Tamil Nadu",
    "warangal":      "Telangana",
    "surathkal":     "Karnataka",
    "nagpur":        "Maharashtra",
    "allahabad":     "Uttar Pradesh",
    "prayagraj":     "Uttar Pradesh",
    "srinagar":      "Jammu & Kashmir",
    "silchar":       "Assam",
    "rourkela":      "Odisha",
    "jaipur":        "Rajasthan",
    "kurukshetra":   "Haryana",
    "calicut":       "Kerala",
    "durgapur":      "West Bengal",
    "hamirpur":      "Himachal Pradesh",
    "jamshedpur":    "Jharkhand",
    "raipur":        "Chhattisgarh",
    "agartala":      "Tripura",
    "manipur":       "Manipur",
    "meghalaya":     "Meghalaya",
    "mizoram":       "Mizoram",
    "nagaland":      "Nagaland",
    "sikkim":        "Sikkim",
    "puducherry":    "Puducherry",
    "pune":          "Maharashtra",
    "kolkata":       "West Bengal",
    "goa":           "Goa",
    "delhi":         "Delhi",
    "surat":         "Gujarat",
    "aizawl":        "Mizoram",
}

def detect_state(name: str) -> str:
    n = name.lower()
    for keyword, state in STATE_HINTS.items():
        if keyword in n:
            return state
    return "India"


# ── Gender / Quota normalisation ───────────────────────────────────────────────

def norm_gender(g: str) -> str:
    g = str(g).strip().lower()
    return "FO" if ("female" in g or g == "fo" or "girl" in g) else "GN"

def norm_quota(q: str) -> str:
    q = str(q).strip().upper()
    if q in ("AI", "HS", "OS"):
        return q
    # JK / LA / GO map to HS for our purposes
    if q in ("JK", "LA", "GO"):
        return "HS"
    return "AI"


# ── File loading ───────────────────────────────────────────────────────────────

def load_file(path: Path) -> pd.DataFrame | None:
    """Load CSV or Excel file into a DataFrame."""
    try:
        if path.suffix.lower() in (".xlsx", ".xls"):
            df = pd.read_excel(path, engine="openpyxl", dtype=str)
        else:
            df = pd.read_csv(path, dtype=str, encoding="utf-8", on_bad_lines="skip")
    except Exception as e:
        print(f"  ERROR loading {path.name}: {e}")
        return None

    df.columns = [str(c).strip() for c in df.columns]
    df = df.dropna(how="all")
    return df


def extract_year_round(filename: str) -> tuple[int, int] | None:
    """Parse year and round from filename. Returns (year, round) or None."""
    year_m  = re.search(r"20(\d{2})", filename)
    round_m = re.search(r"[rR](\d)", filename)
    if not year_m:
        return None
    year  = 2000 + int(year_m.group(1))
    round_num = int(round_m.group(1)) if round_m else 6
    return year, round_num


# ── Core processing ────────────────────────────────────────────────────────────

def process_files(input_dir: Path, target_rounds: list[int] | None = None) -> tuple[dict, dict, dict]:
    """
    Process all CSV/Excel files in input_dir.
    Returns:
        by_institute  { code: [row, ...] }
        inst_meta     { code: {name, type, state} }
        prog_meta     { slug: label }
    """
    files = sorted(input_dir.glob("*.csv")) + sorted(input_dir.glob("*.xlsx")) + sorted(input_dir.glob("*.xls"))
    if not files:
        print(f"No CSV/Excel files found in {input_dir}")
        print("Run: python scripts/scrape_josaa.py  to download data first")
        return {}, {}, {}

    # Code registry: name → code (so the same institute always gets the same code)
    name_to_code_map: dict[str, str] = {}
    code_counter: dict[str, int] = {}  # track collisions

    by_institute: dict[str, list] = defaultdict(list)
    inst_meta:    dict[str, dict] = {}
    prog_set:     dict[str, str]  = {}   # slug → label

    total_rows = 0

    # Check if any file has a Year/Round column (Kaggle multi-year format)
    for path in files:
        yr = extract_year_round(path.name)
        df = load_file(path)
        if df is None:
            continue

        print(f"  {path.name} ({len(df):,} rows)")

        # Detect if file has its own Year column (Kaggle format)
        has_year_col  = any(c.lower() in ("year",)  for c in df.columns)
        has_round_col = any(c.lower() in ("round",) for c in df.columns)

        # Column resolution
        def col(candidates: list[str]) -> str | None:
            for c in candidates:
                for col in df.columns:
                    if c.lower() == col.lower():
                        return col
            return None

        c_inst  = col(["Institute", "Institute Name", "INSTITUTE NAME", "institute"])
        c_prog  = col(["Academic Program Name", "Branch", "Program Name", "ACADEMIC PROGRAM NAME", "program"])
        c_quota = col(["Quota", "QUOTA", "quota"])
        c_seat  = col(["Seat Type", "Category", "SEAT TYPE", "category"])
        c_gen   = col(["Gender", "GENDER", "gender"])
        c_or    = col(["Opening Rank", "OR", "OPENING RANK", "orank"])
        c_cr    = col(["Closing Rank", "CR", "CLOSING RANK", "crank"])
        c_year  = col(["Year", "YEAR", "year"]) if has_year_col else None
        c_round = col(["Round", "ROUND", "Round No", "ROUND NO", "round"]) if has_round_col else None

        if not c_cr or not c_inst or not c_prog:
            print(f"    Skipping: missing required columns (got: {list(df.columns)[:8]})")
            continue

        for _, row in df.iterrows():
            cr_raw = str(row[c_cr]).strip()
            if not cr_raw.isdigit():
                continue
            cr = int(cr_raw)
            or_ = int(str(row[c_or]).strip()) if c_or and str(row[c_or]).strip().isdigit() else 0

            # Year / round
            if c_year:
                y_raw = str(row[c_year]).strip()
                year_val = int(y_raw) if y_raw.isdigit() else (yr[0] if yr else 2024)
            else:
                year_val = yr[0] if yr else 2024

            if c_round:
                r_raw = str(row[c_round]).strip()
                round_val = int(r_raw) if r_raw.isdigit() else (yr[1] if yr else 6)
            else:
                round_val = yr[1] if yr else 6

            if target_rounds and round_val not in target_rounds:
                continue

            # Institute
            inst_name = str(row[c_inst]).strip()
            if not inst_name or inst_name.lower() in ("nan", "none", "institute"):
                continue

            # Get or create code
            if inst_name not in name_to_code_map:
                base_code = name_to_code(inst_name)
                if base_code in code_counter:
                    code_counter[base_code] += 1
                    code = f"{base_code}-{code_counter[base_code]}"
                else:
                    code_counter[base_code] = 0
                    code = base_code
                name_to_code_map[inst_name] = code

                inst_meta[code] = {
                    "code":      code,
                    "name":      inst_name,
                    "short":     _short_name(inst_name),
                    "type":      detect_type(inst_name),
                    "state":     detect_state(inst_name),
                    "stateCode": "",
                    "programs":  [],
                }

            code = name_to_code_map[inst_name]

            # Program
            prog_raw  = str(row[c_prog]).strip()
            prog_slug, prog_label = normalize_program(prog_raw)
            prog_set[prog_slug] = prog_label

            # Track programs per institute
            if prog_slug not in inst_meta[code]["programs"]:
                inst_meta[code]["programs"].append(prog_slug)

            by_institute[code].append({
                "y":        year_val,
                "r":        round_val,
                "prog":     prog_slug,
                "progName": prog_raw,
                "quota":    norm_quota(str(row[c_quota]).strip() if c_quota else "AI"),
                "seat":     str(row[c_seat]).strip() if c_seat else "OPEN",
                "gen":      norm_gender(str(row[c_gen]).strip() if c_gen else "GN"),
                "or":       or_,
                "cr":       cr,
            })
            total_rows += 1

    print(f"\nProcessed {total_rows:,} total rows → {len(by_institute)} institutes, {len(prog_set)} programs")
    return dict(by_institute), inst_meta, prog_set


def _short_name(name: str) -> str:
    """IIT Bombay from Indian Institute of Technology Bombay etc."""
    n = name.strip()
    m = re.search(r"indian institute of technology[,\s]+(.+)", n, re.I)
    if m:
        return f"IIT {m.group(1).strip().title()}"
    m = re.search(r"national institute of technology[,\s]+(.+)", n, re.I)
    if m:
        return f"NIT {m.group(1).strip().title()}"
    m = re.search(r"indian institute of information technology[,\s]+(.+)", n, re.I)
    if m:
        return f"IIIT {m.group(1).strip().title()}"
    return n


# ── Output writers ─────────────────────────────────────────────────────────────

def write_institute_files(by_institute: dict, out_dir: Path):
    inst_dir = out_dir / "cutoffs" / "by-institute"
    inst_dir.mkdir(parents=True, exist_ok=True)
    for code, rows in by_institute.items():
        (inst_dir / f"{code}.json").write_text(
            json.dumps(rows, separators=(",", ":")), encoding="utf-8"
        )
    print(f"Wrote {len(by_institute)} per-institute files → {inst_dir}")


def write_rank_index(by_institute: dict, out_dir: Path):
    rank_dir = out_dir / "rank-index"
    rank_dir.mkdir(parents=True, exist_ok=True)

    combos: dict[tuple, list] = defaultdict(list)
    for code, rows in by_institute.items():
        for row in rows:
            key = (row["seat"], row["quota"], row["gen"], row["y"], row["r"])
            combos[key].append({"cr": row["cr"], "or": row["or"], "inst": code, "prog": row["prog"]})

    for (seat, quota, gen, year, round_num), rows in combos.items():
        rows_sorted = sorted(rows, key=lambda r: r["cr"])
        filename = f"{seat}-{quota}-{gen}-{year}-r{round_num}.json".lower()
        (rank_dir / filename).write_text(
            json.dumps({"meta": {"seat": seat, "quota": quota, "gen": gen, "year": year, "round": round_num}, "rows": rows_sorted}, separators=(",", ":")),
            encoding="utf-8"
        )
    print(f"Wrote {len(combos)} rank-index files → {rank_dir}")

    # Write "latest" aliases (max round of max year)
    years = {k[3] for k in combos}
    if years:
        latest_year = max(years)
        # Find the highest round available for the latest year
        rounds_for_latest = {k[4] for k in combos if k[3] == latest_year}
        latest_round = max(rounds_for_latest)
        count = 0
        for (seat, quota, gen, year, round_num) in combos:
            if year == latest_year and round_num == latest_round:
                src = rank_dir / f"{seat}-{quota}-{gen}-{year}-r{round_num}.json".lower()
                dst = rank_dir / f"{seat}-{quota}-{gen}-latest.json".lower()
                if src.exists():
                    dst.write_bytes(src.read_bytes())
                    count += 1
        print(f"Wrote {count} latest aliases for {latest_year} R{latest_round}")
        return latest_year, latest_round
    return None, None


def write_index(inst_meta: dict, prog_set: dict, out_dir: Path, all_years: list[int], latest_year: int = None, latest_round: int = None):
    institutes = sorted(inst_meta.values(), key=lambda i: (i["type"], i["name"]))
    programs   = [{"slug": s, "label": l, "shortLabel": l[:20], "duration": 4} for s, l in sorted(prog_set.items())]

    index = {
        "generatedAt": __import__("datetime").date.today().isoformat(),
        "years":       sorted(all_years),
        "latestYear":  latest_year or (max(all_years) if all_years else None),
        "latestRound": latest_round,
        "institutes":  institutes,
        "programs":    programs,
    }
    (out_dir / "index.json").write_text(
        json.dumps(index, separators=(",", ":"), ensure_ascii=False), encoding="utf-8"
    )
    print(f"Wrote index.json ({len(institutes)} institutes, {len(programs)} programs)")


# ── Main ───────────────────────────────────────────────────────────────────────

def main():
    ap = argparse.ArgumentParser(description="Parse JoSAA CSV/Excel files into app JSON")
    ap.add_argument("--input",  default="data/raw",   help="Directory with CSV/Excel files")
    ap.add_argument("--output", default="public/data", help="Output directory")
    ap.add_argument("--rounds", nargs="+", type=int,   help="Only include these rounds (e.g. --rounds 6)")
    args = ap.parse_args()

    input_dir  = Path(args.input)
    output_dir = Path(args.output)
    output_dir.mkdir(parents=True, exist_ok=True)

    print(f"Reading from: {input_dir.resolve()}")
    print(f"Writing to:   {output_dir.resolve()}\n")

    by_institute, inst_meta, prog_set = process_files(input_dir, args.rounds)

    if not by_institute:
        print("\nNothing to write. Run scrape_josaa.py first.")
        return

    # Collect all years present
    all_years = sorted({row["y"] for rows in by_institute.values() for row in rows})

    write_institute_files(by_institute, output_dir)
    latest_year, latest_round = write_rank_index(by_institute, output_dir)
    write_index(inst_meta, prog_set, output_dir, all_years, latest_year, latest_round)

    print(f"\nAll done! Run the app: npm run dev")


if __name__ == "__main__":
    main()
