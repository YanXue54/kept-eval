#!/usr/bin/env python3
"""
Deterministic PersonaMem-v2 200-item benchmark & chat reconstructor.
Rebuilds prospective_200_clean.json (with exact A/B/C/D option permutations and
SHA-256 query verification) and downloads all 200 persona chats from pinned
Hugging Face commit ed956dea41521fc4499acbc63f966e0fd3c053ba.

Usage:
  python3 reconstruct_personamem_v2_200.py [--skip-chats]
"""
import argparse, ast, csv, hashlib, json, urllib.request
from pathlib import Path

def download_file(url: str, dst: Path):
    req = urllib.request.Request(url, headers={"User-Agent": "kept-eval-repro/2.5"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        dst.write_bytes(resp.read())

def main():
    here = Path(__file__).resolve().parent
    ap = argparse.ArgumentParser()
    ap.add_argument("--manifest", default=str(here / "prospective_200_manifest.json"))
    ap.add_argument("--out-json", default=str(here / "prospective_200_clean.json"))
    ap.add_argument("--chat-dir", default=str(here / "chats"))
    ap.add_argument("--csv-cache", default=str(here / "benchmark_text.csv"))
    ap.add_argument("--skip-chats", action="store_true")
    args = ap.parse_args()

    man = json.loads(Path(args.manifest).read_text(encoding="utf-8"))
    repo, sha = man["hf_repo"], man["hf_sha"]
    csv_path = Path(args.csv_cache)
    if not csv_path.exists():
        print(f"[HF] Downloading benchmark_text.csv from {repo}@{sha[:12]} ...")
        download_file(f"https://huggingface.co/datasets/{repo}/resolve/{sha}/benchmark/text/benchmark_text.csv", csv_path)

    with open(csv_path, encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))

    rebuilt_items = []
    for meta in man["items"]:
        row = rows[meta["csv_row_index"]]
        uq = ast.literal_eval(row["user_query"])["content"] if row["user_query"].startswith("{") else row["user_query"]
        q_sha = hashlib.sha256(uq.encode("utf-8")).hexdigest()
        assert q_sha == meta["query_sha256"], f"Query SHA mismatch on {meta['id']}"
        inc = ast.literal_eval(row["incorrect_answers"])
        pool = [row["correct_answer"]] + list(inc)
        opts = {L: pool[idx] for L, idx in zip(["A", "B", "C", "D"], meta["option_perm"])}
        rebuilt_items.append({
            "id": meta["id"],
            "persona_id": meta["persona_id"],
            "chat_file": meta["chat_file"],
            "pref_type": meta["pref_type"],
            "scenario": meta["scenario"],
            "updated": meta["updated"],
            "query": uq,
            "options": opts,
            "gold_letter": meta["gold_letter"],
        })

    out_obj = {"hf_repo": repo, "hf_sha": sha, "seed": man["seed"], "n": len(rebuilt_items), "items": rebuilt_items}
    Path(args.out_json).write_text(json.dumps(out_obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    print(f"[OK] Reconstructed & SHA-256 verified {len(rebuilt_items)} items -> {args.out_json}")

    if not args.skip_chats:
        chat_dir = Path(args.chat_dir)
        chat_dir.mkdir(parents=True, exist_ok=True)
        unique = sorted({(m["chat_file"], m["chat_hf_path"]) for m in man["items"]})
        done = 0
        for cf, hf_p in unique:
            dst = chat_dir / cf
            if not dst.exists() or dst.stat().st_size == 0:
                download_file(f"https://huggingface.co/datasets/{repo}/resolve/{sha}/{hf_p}", dst)
            done += 1
            if done % 40 == 0 or done == len(unique):
                print(f"  [Chats] {done}/{len(unique)} ready")
        print(f"[DONE] All {len(unique)} persona chat files ready in {chat_dir}")

if __name__ == "__main__":
    main()
