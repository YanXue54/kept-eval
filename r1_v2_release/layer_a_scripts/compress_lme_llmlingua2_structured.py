#!/usr/bin/env python3
"""
Phase 2 Experiment P2-3B (Ultra-Fair Structured Neural Baseline — Pure Local RTX 5070 Ti GPU):
LLMLingua-2 (Structured / Header-Preserved) on exact JS-exported top-10 BAAI/bge-m3 pools (n = 400).
Preserves every `- [YYYY-MM-DD] User:` / `- [YYYY-MM-DD] Assistant:` header verbatim and retains short turns
(<= 115 BPE tokens, ~460 chars) intact; uses LLMLingua-2 (BERT-multilingual-meetingbank) to condense every
long turn (> 115 BPE tokens) down to ~115 BPE tokens (matching the 460-char symmetric window cap of Sym. Q-Window),
packing sequentially up to the exact B = 3,600 token cap (approx char/3.4 budget matching JS estimateTokens).
"""
import json, os, re, time
from pathlib import Path
import numpy as np
import torch
import tiktoken

os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")

ROOT = Path(r"c:\Users\yx\projects\yanghua")
OUT_DIR = ROOT / "eval" / "results_r1" / "open_dense_bge_m3_llmlingua2"
POOLS_PATH = OUT_DIR / "top10_pools_400.jsonl"
OUT_JSONL = OUT_DIR / "compressed_structured_400.jsonl"

TURN_RE = re.compile(r"^(- \[[^\]]*\] (?:User|Assistant): )(.*)$", re.DOTALL)


def estimate_tokens_js(s: str) -> int:
    # Mirrors presentation.js estimateTokens (ceil(ascii/4 + cjk/1.5) roughly ~ len/3.4-4)
    if not s:
        return 0
    cjk = sum(1 for ch in s if "\u4e00" <= ch <= "\u9fff")
    other = len(s) - cjk
    return int(np.ceil(cjk / 1.5 + other / 4.0))


def main():
    from llmlingua import PromptCompressor
    device = "cuda" if torch.cuda.is_available() else "cpu"
    dev_name = torch.cuda.get_device_name(0) if device == "cuda" else "Intel Core i9-13900HX CPU"
    print(f"[LLMLingua-2 Structured] Loading model on {device} ({dev_name})...", flush=True)
    llm_lingua = PromptCompressor(
        model_name="microsoft/llmlingua-2-bert-base-multilingual-cased-meetingbank",
        use_llmlingua2=True,
        device_map=device,
    )
    if device == "cuda":
        _ = llm_lingua.compress_prompt("Hello world this is a warmup prompt.", rate=0.5, drop_consecutive=True)
        torch.cuda.synchronize()

    enc = tiktoken.get_encoding("cl100k_base")
    pools = [json.loads(ln) for ln in POOLS_PATH.read_text(encoding="utf-8").splitlines() if ln.strip()]

    done_ids = set()
    if OUT_JSONL.exists():
        for ln in OUT_JSONL.read_text(encoding="utf-8").splitlines():
            if not ln.strip():
                continue
            try:
                done_ids.add(json.loads(ln)["question_id"])
            except Exception:
                pass

    print(f"[LLMLingua-2 Structured] tasks={len(pools)}, done={len(done_ids)}, todo={len(pools)-len(done_ids)}", flush=True)
    header = "Retrieved Conversation Turns (Dense BGE-M3 + Structured LLMLingua-2):\n"
    body_budget = 3600 - estimate_tokens_js(header)
    target_turn_bpe = 115  # ~460 chars symmetric cap, matching Sym. Q-Window
    latencies = []

    for idx, p in enumerate(pools):
        qid = p["question_id"]
        if qid in done_ids:
            continue
        chunks = p["chunks"]
        if device == "cuda":
            torch.cuda.synchronize()
        t0 = time.perf_counter()

        lines = []
        used_tok = 0
        turns_compressed = 0
        for ch in chunks:
            m = TURN_RE.match(ch)
            if m:
                prefix, body = m.group(1), m.group(2).strip()
            else:
                prefix, body = "", ch.strip()
            body_bpe = len(enc.encode(body))
            if body_bpe > target_turn_bpe:
                rate = max(0.08, min(0.95, float(target_turn_bpe) / max(1, body_bpe)))
                res = llm_lingua.compress_prompt(
                    body,
                    rate=rate,
                    force_tokens=[".", ",", ":", "$", "%", "?"],
                    drop_consecutive=True,
                )
                body = res["compressed_prompt"].replace("\n", " ").strip()
                turns_compressed += 1
            ln = prefix + body
            tk = estimate_tokens_js(ln) + 1
            if used_tok + tk > body_budget:
                if not lines:
                    ln = ln[: max(200, int((body_budget - 4) * 3.4))]
                    lines.append(ln)
                break
            lines.append(ln)
            used_tok += tk

        if device == "cuda":
            torch.cuda.synchronize()
        ms = (time.perf_counter() - t0) * 1000.0
        full_ctx = header + "\n".join(lines)
        comp_bpe = len(enc.encode(full_ctx))
        latencies.append(ms)

        rec = {
            "question_id": qid,
            "question_type": p.get("question_type"),
            "turns_kept": len(lines),
            "turns_compressed": turns_compressed,
            "comp_bpe_tokens": comp_bpe,
            "compress_ms": round(ms, 2),
            "device": dev_name,
            "context": full_ctx,
        }
        with OUT_JSONL.open("a", encoding="utf-8") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")

        if (idx + 1) % 50 == 0 or (idx + 1) == len(pools):
            p50 = float(np.median(latencies)) if latencies else 0.0
            print(f"  [LLMLingua-2 Struct | GPU] {idx+1}/{len(pools)} | last={ms:.1f}ms | running p50={p50:.1f}ms | turns={len(lines)} comp_bpe={comp_bpe}", flush=True)

    all_recs = [json.loads(ln) for ln in OUT_JSONL.read_text(encoding="utf-8").splitlines() if ln.strip()]
    all_ms = np.array([r["compress_ms"] for r in all_recs], dtype=float)
    all_tok = np.array([r["comp_bpe_tokens"] for r in all_recs], dtype=float)
    all_turns = np.array([r["turns_kept"] for r in all_recs], dtype=float)
    stats = {
        "model": "microsoft/llmlingua-2-bert-base-multilingual-cased-meetingbank",
        "protocol": "Header-Preserved Structured LLMLingua-2: verbatim - [YYYY-MM-DD] Role: prefix; turns <= 115 BPE intact; turns > 115 BPE compressed via LLMLingua-2 to ~115 BPE; packed sequentially to B = 3,600",
        "gpu_device": dev_name,
        "n": len(all_recs),
        "gpu_mean_ms": round(float(np.mean(all_ms)), 2),
        "gpu_p50_ms": round(float(np.percentile(all_ms, 50)), 2),
        "gpu_p95_ms": round(float(np.percentile(all_ms, 95)), 2),
        "bpe_p50": round(float(np.percentile(all_tok, 50)), 1),
        "bpe_p95": round(float(np.percentile(all_tok, 95)), 1),
        "bpe_max": int(np.max(all_tok)),
        "mean_turns_kept": round(float(np.mean(all_turns)), 2),
    }
    (OUT_DIR / "compression_structured_stats.json").write_text(json.dumps(stats, indent=2), encoding="utf-8")
    print("\n=== STRUCTURED LLMLINGUA-2 COMPRESSION COMPLETE ===", flush=True)
    print(json.dumps(stats, indent=2), flush=True)


if __name__ == "__main__":
    main()
