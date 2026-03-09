#!/usr/bin/env python3
"""
Scrape JoSAA Opening & Closing Ranks from the official archive.

Source: https://josaa.admissions.nic.in/applicant/seatmatrix/openingclosingrankarchieve.aspx
Covers: 2016–2024, all rounds (1–6)

Usage:
    pip install requests beautifulsoup4 lxml pandas
    python scripts/scrape_josaa.py                        # scrape all years
    python scripts/scrape_josaa.py --years 2022 2023 2024 # specific years
    python scripts/scrape_josaa.py --rounds 6             # only round 6
    python scripts/scrape_josaa.py --resume               # skip already-scraped files

Output: data/raw/josaa_{year}_r{round}.csv
"""

import csv
import time
import argparse
import re
from pathlib import Path

try:
    import requests
    from bs4 import BeautifulSoup
except ImportError:
    print("Install dependencies: pip install requests beautifulsoup4 lxml")
    exit(1)

BASE_URL = "https://josaa.admissions.nic.in/applicant/seatmatrix/openingclosingrankarchieve.aspx"

YEARS  = list(range(2016, 2025))   # 2016 to 2024 (2025 counselling not yet in archive)
ROUNDS = list(range(1, 7))         # 1 to 6

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.5",
    "Content-Type": "application/x-www-form-urlencoded",
    "Origin": "https://josaa.admissions.nic.in",
    "Referer": BASE_URL,
}

# ── ASP.NET helpers ────────────────────────────────────────────────────────────

def get_hidden_fields(soup: BeautifulSoup) -> dict:
    """Extract all hidden inputs (VIEWSTATE, EVENTVALIDATION, etc.)."""
    fields = {}
    for inp in soup.find_all("input", type="hidden"):
        name = inp.get("name", "")
        if name:
            fields[name] = inp.get("value", "")
    return fields


def get_dropdown_value(soup: BeautifulSoup, select_id: str, target_text: str) -> str | None:
    """Return option value whose text matches target_text."""
    sel = soup.find("select", id=select_id)
    if not sel:
        return None
    for opt in sel.find_all("option"):
        if target_text.strip() in opt.get_text(strip=True):
            return opt.get("value", "")
    return None


# ── Table parsing ──────────────────────────────────────────────────────────────

def parse_table(soup: BeautifulSoup) -> list[dict]:
    """Parse the cutoff GridView table and return list of row dicts."""
    table = soup.find("table", id="ctl00_ContentPlaceHolder1_GridView1")
    if not table:
        # Fallback: any large table on page
        tables = soup.find_all("table")
        table = max(tables, key=lambda t: len(t.find_all("tr")), default=None)
    if not table:
        return []

    rows = table.find_all("tr")
    if len(rows) < 2:
        return []

    # Header row
    header_cells = rows[0].find_all(["th", "td"])
    headers = [c.get_text(strip=True) for c in header_cells]

    # Normalise header names
    col_map = {}
    for i, h in enumerate(headers):
        hl = h.lower()
        if "institute" in hl:
            col_map["institute"] = i
        elif "program" in hl or "branch" in hl:
            col_map["program"] = i
        elif "quota" in hl:
            col_map["quota"] = i
        elif "seat" in hl or "category" in hl:
            col_map["seat_type"] = i
        elif "gender" in hl:
            col_map["gender"] = i
        elif "opening" in hl:
            col_map["opening_rank"] = i
        elif "closing" in hl:
            col_map["closing_rank"] = i

    if "closing_rank" not in col_map:
        return []

    records = []
    for tr in rows[1:]:
        cells = tr.find_all(["td", "th"])
        if len(cells) < max(col_map.values()) + 1:
            continue
        def cell(key):
            return cells[col_map[key]].get_text(strip=True) if key in col_map else ""

        cr_raw = cell("closing_rank")
        or_raw = cell("opening_rank")
        if not cr_raw.isdigit():
            continue

        records.append({
            "Institute":            cell("institute"),
            "Academic Program Name": cell("program"),
            "Quota":                cell("quota"),
            "Seat Type":            cell("seat_type"),
            "Gender":               cell("gender"),
            "Opening Rank":         or_raw,
            "Closing Rank":         cr_raw,
        })

    return records


# ── Core scrape logic ──────────────────────────────────────────────────────────

def scrape_year_round(session: requests.Session, year: int, round_num: int) -> list[dict]:
    """Fetch all records for a given year + round."""

    # Step 1: GET the page to grab VIEWSTATE
    resp = session.get(BASE_URL, headers=HEADERS, timeout=30)
    resp.raise_for_status()
    soup = BeautifulSoup(resp.text, "lxml")
    hidden = get_hidden_fields(soup)

    # Year value IS the year itself in the dropdown (value='2024', value='2023', etc.)
    year_val = str(year)
    # Verify the year exists in dropdown
    year_sel = soup.find("select", id="ctl00_ContentPlaceHolder1_ddlYear")
    if year_sel:
        valid_years = [o.get("value") for o in year_sel.find_all("option")]
        if year_val not in valid_years:
            print(f"    Year {year} not in archive (available: {[v for v in valid_years if v != '0']})")
            return []

    # Step 2: POST with year selected — this triggers the round dropdown to populate
    payload = {
        **hidden,
        "__EVENTTARGET":   "ctl00$ContentPlaceHolder1$ddlYear",
        "__EVENTARGUMENT": "",
        "ctl00$ContentPlaceHolder1$ddlYear":     year_val,
        "ctl00$ContentPlaceHolder1$ddlroundno":  "0",
        "ctl00$ContentPlaceHolder1$ddlInstype":  "0",
        "ctl00$ContentPlaceHolder1$ddlInstitute":"0",
        "ctl00$ContentPlaceHolder1$ddlBranch":   "0",
        "ctl00$ContentPlaceHolder1$ddlSeatType": "0",
    }
    resp = session.post(BASE_URL, data=payload, headers=HEADERS, timeout=30)
    resp.raise_for_status()
    soup = BeautifulSoup(resp.text, "lxml")
    hidden = get_hidden_fields(soup)

    # Step 3: Now round dropdown is populated — find the round option value
    round_val = get_dropdown_value(soup, "ctl00_ContentPlaceHolder1_ddlroundno", str(round_num))
    if round_val is None:
        # Try matching just the number
        round_sel = soup.find("select", id="ctl00_ContentPlaceHolder1_ddlroundno")
        if round_sel:
            opts = [(o.get("value"), o.get_text(strip=True)) for o in round_sel.find_all("option")]
            print(f"    Available rounds for {year}: {opts}")
        print(f"    Round {round_num} not available for {year} — skipping")
        return []

    # Step 4: POST with round selected + click Search to load the data table
    payload = {
        **hidden,
        "__EVENTTARGET":   "",
        "__EVENTARGUMENT": "",
        "ctl00$ContentPlaceHolder1$ddlYear":     year_val,
        "ctl00$ContentPlaceHolder1$ddlroundno":  round_val,
        "ctl00$ContentPlaceHolder1$ddlInstype":  "0",
        "ctl00$ContentPlaceHolder1$ddlInstitute":"0",
        "ctl00$ContentPlaceHolder1$ddlBranch":   "0",
        "ctl00$ContentPlaceHolder1$ddlSeatType": "0",
        "ctl00$ContentPlaceHolder1$Button1":     "Search",
    }
    resp = session.post(BASE_URL, data=payload, headers=HEADERS, timeout=60)
    resp.raise_for_status()
    soup = BeautifulSoup(resp.text, "lxml")

    records = parse_table(soup)

    # Step 5: Handle pagination if present (ASP.NET pager links)
    page = 2
    while True:
        pager = soup.find("tr", class_="GridPager")
        if not pager:
            break
        next_link = None
        for a in pager.find_all("a"):
            if a.get_text(strip=True) == str(page):
                next_link = a
                break
        if not next_link:
            break

        hidden = get_hidden_fields(soup)
        payload = {
            **hidden,
            "__EVENTTARGET":   "ctl00$ContentPlaceHolder1$GridView1",
            "__EVENTARGUMENT": f"Page${page}",
            "ctl00$ContentPlaceHolder1$ddlYear":     year_val,
            "ctl00$ContentPlaceHolder1$ddlroundno":  round_val,
            "ctl00$ContentPlaceHolder1$ddlInstype":  "0",
            "ctl00$ContentPlaceHolder1$ddlInstitute":"0",
            "ctl00$ContentPlaceHolder1$ddlBranch":   "0",
            "ctl00$ContentPlaceHolder1$ddlSeatType": "0",
        }
        resp = session.post(BASE_URL, data=payload, headers=HEADERS, timeout=60)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, "lxml")
        new_records = parse_table(soup)
        if not new_records:
            break
        records.extend(new_records)
        page += 1
        time.sleep(0.5)

    return records


def save_csv(records: list[dict], out_path: Path):
    if not records:
        return
    fieldnames = ["Institute", "Academic Program Name", "Quota", "Seat Type", "Gender", "Opening Rank", "Closing Rank"]
    with open(out_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(records)
    print(f"    Saved {len(records):,} rows → {out_path.name}")


# ── Main ───────────────────────────────────────────────────────────────────────

def main():
    ap = argparse.ArgumentParser(description="Scrape JoSAA archive data")
    ap.add_argument("--years",  nargs="+", type=int, default=YEARS,  help="Years to scrape (default: all)")
    ap.add_argument("--rounds", nargs="+", type=int, default=ROUNDS, help="Rounds to scrape (default: all)")
    ap.add_argument("--output", default="data/raw", help="Output directory")
    ap.add_argument("--resume", action="store_true", help="Skip already-scraped files")
    ap.add_argument("--delay",  type=float, default=2.0, help="Seconds between requests (default: 2)")
    args = ap.parse_args()

    out_dir = Path(args.output)
    out_dir.mkdir(parents=True, exist_ok=True)

    session = requests.Session()
    session.headers.update({"User-Agent": HEADERS["User-Agent"]})

    total_saved = 0
    total_rows  = 0

    for year in sorted(args.years):
        for round_num in sorted(args.rounds):
            out_path = out_dir / f"josaa_{year}_r{round_num}.csv"

            if args.resume and out_path.exists() and out_path.stat().st_size > 1000:
                print(f"  [{year} R{round_num}] Already exists — skipping")
                continue

            print(f"  [{year} R{round_num}] Fetching...")
            try:
                records = scrape_year_round(session, year, round_num)
                if records:
                    save_csv(records, out_path)
                    total_saved += 1
                    total_rows  += len(records)
                else:
                    print(f"    No data returned")
            except requests.exceptions.RequestException as e:
                print(f"    Network error: {e} — will retry once")
                time.sleep(5)
                try:
                    records = scrape_year_round(session, year, round_num)
                    if records:
                        save_csv(records, out_path)
                        total_saved += 1
                        total_rows  += len(records)
                except Exception as e2:
                    print(f"    Failed again: {e2} — skipping")
            except Exception as e:
                print(f"    Unexpected error: {e} — skipping")

            time.sleep(args.delay)

    print(f"\nDone. Scraped {total_rows:,} rows into {total_saved} files in {out_dir}/")
    print("Next step: python scripts/parse_josaa.py")


if __name__ == "__main__":
    main()
