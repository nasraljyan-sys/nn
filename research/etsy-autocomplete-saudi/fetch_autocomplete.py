#!/usr/bin/env python3
"""Fetch Etsy search-bar autocomplete suggestions for queries read from stdin.
Caches every response in cache.jsonl so no query is sent twice; ~1.2s between requests."""
import json, os, subprocess, sys, time, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, "cache.jsonl")

def load():
    c = {}
    if os.path.exists(CACHE):
        for line in open(CACHE, encoding="utf-8"):
            r = json.loads(line)
            c[r["q"]] = r["s"]
    return c

def fetch(q):
    url = "https://www.etsy.com/suggestions_ajax.php?search_query=" + urllib.parse.quote(q)
    out = subprocess.run(["curl", "-s", "-A", "etsy-keyword-research/1.0", url],
                         capture_output=True, text=True, timeout=30).stdout
    data = json.loads(out)
    return [r["query"] for r in data.get("results", []) if not r.get("shop_suggestion_item")]

def main():
    cache = load()
    qs = [l.strip() for l in sys.stdin if l.strip()]
    with open(CACHE, "a", encoding="utf-8") as f:
        for q in qs:
            if q not in cache:
                try:
                    s = fetch(q)
                except Exception as e:
                    print(f"!! {q}: {e}", file=sys.stderr); time.sleep(3); continue
                cache[q] = s
                f.write(json.dumps({"q": q, "s": s}, ensure_ascii=False) + "\n"); f.flush()
                time.sleep(1.2)
            s = cache[q]
            # print only suggestions that add something beyond the typed text itself
            new = [x for x in s if x != q]
            print(f"[{q}] -> " + " | ".join(new) if new else f"[{q}] -> (none)")

if __name__ == "__main__":
    main()
