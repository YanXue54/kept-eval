#!/usr/bin/env python3
"""
Phase 2 Experiment P2-3 (Stage A — Local RTX 5070 Ti GPU + Matched i9-13900HX CPU Latency Audit):
LLMLingua-2 (Pan et al., Findings ACL 2024) on exact JS-exported top-10 BAAI/bge-m3 pools (n = 400).
Model: microsoft/llmlingua-2-bert-base-multilingual-cased-meetingbank
Fair-budget protocol: single-string compression with rate = min(1.0, 3450 / raw_bpe) so compressed
BPE length lands fairly at ~3,250-3,550 tokens (matching B = 3,600 without token starvation).
"""
import json, os, time
from pathlib import Path
import numpy as np
import torch
import tiktoken

os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")

ROOT = Path(r"c:\Users\yx\projects\yanghua")
OUT_DIR = ROOT / "eval" / "results_r1" / "open_dense_bge_m3_llmlingua2"
POOLS_PATH = OUT_DIR / "top10_pools_400.jsonl"
OUT_JSONL = OUT_DIR / "compressed_400.jsonl"


def main():
    from llmlingua import PromptCompressor
    device = "cuda" if torch.cuda.is_available() else "cpu"
    dev_name = torch.cuda.get_device_name(0) if device == "cuda" else "Intel Core i9-13900HX CPU"
    print(f"[LLMLingua-2] Loading model on {device} ({dev_name})...", flush=True)
    t_load0 = time.perf_counter()
    llm_lingua = PromptCompressor(
        model_name="microsoft/llmlingua-2-bert-base-multilingual-cased-meetingbank",
        use_llmlingua2=True,
        device_map=device,
    )
    print(f"[LLMLingua-2] Loaded model in {time.perf_counter() - t_load0:.2f}s", flush=True)

    enc = tiktoken.get_encoding("cl100k_base")
    pools = [json.loads(ln) for ln in POOLS_PATH.read_text(encoding="utf-8").splitlines() if ln.strip()]

    # Warm up CUDA kernels so latency distribution reflects steady-state inference
    if device == "cuda":
        _ = llm_lingua.compress_prompt(
            "User: Hello.\nAssistant: Hi there, how can I help you today?",
            rate=0.5,
            force_tokens=["\n", "-", "[", "]", ":"],
            drop_consecutive=True,
        )
        torch.cuda.synchronize()

    done_ids = set()
    if OUT_JSONL.exists():
        for ln in OUT_JSONL.read_text(encoding="utf-8").splitlines():
            if not ln.strip():
                continue
            try:
                done_ids.add(json.loads(ln)["question_id"])
            except Exception:
                pass

    print(f"[LLMLingua-2] D_test tasks={len(pools)}, already_done={len(done_ids)}, todo={len(pools)-len(done_ids)}", flush=True)
    latencies = []
    header = "Retrieved Conversation Turns (Dense BGE-M3 + LLMLingua-2):\n"
    target_body_tok = 3450

    for idx, p in enumerate(pools):
        qid = p["question_id"]
        if qid in done_ids:
            continue
        raw_text = "\n".join(p["chunks"])
        raw_bpe = len(enc.encode(raw_text))

        if device == "cuda":
            torch.cuda.synchronize()
        t0 = time.perf_counter()
        if raw_bpe <= target_body_tok:
            comp_body = raw_text
        else:
            rate = min(1.0, float(target_body_tok) / max(1, raw_bpe))
            res = llm_lingua.compress_prompt(
                raw_text,
                rate=rate,
                force_tokens=["\n", "-", "[", "]", ":"],
                drop_consecutive=True,
            )
            comp_body = res["compressed_prompt"]
        if device == "cuda":
            torch.cuda.synchronize()
        ms = (time.perf_counter() - t0) * 1000.0
        full_ctx = header + comp_body
        comp_bpe = len(enc.encode(full_ctx))
        latencies.append(ms)

        rec = {
            "question_id": qid,
            "question_type": p.get("question_type"),
            "raw_bpe_tokens": raw_bpe,
            "comp_bpe_tokens": comp_bpe,
            "compress_ms": round(ms, 2),
            "device": dev_name,
            "context": full_ctx,
        }
        with OUT_JSONL.open("a", encoding="utf-8") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")

        if (idx + 1) % 50 == 0 or (idx + 1) == len(pools):
            p50 = float(np.median(latencies)) if latencies else 0.0
            print(f"  [LLMLingua-2 | GPU] {idx+1}/{len(pools)} | last={ms:.1f}ms | running p50={p50:.1f}ms | raw={raw_bpe} -> comp={comp_bpe} tok", flush=True)

    # Also measure exact matched-hardware CPU latency on 10 representative prompts with identical str_rate protocol
    print("[LLMLingua-2] Measuring matched-CPU (Intel Core i9-13900HX) str_rate latency on 10 prompts...", flush=True)
    del llm_lingua
    if device == "cuda":
        torch.cuda.empty_cache()
    cpu_comp = PromptCompressor(
        model_name="microsoft/llmlingua-2-bert-base-multilingual-cased-meetingbank",
        use_llmlingua2=True,
        device_map="cpu",
    )
    cpu_ms = []
    for p in pools[:10]:
        raw_text = "\n".join(p["chunks"])
        raw_bpe = len(enc.encode(raw_text))
        rate = min(1.0, float(target_body_tok) / max(1, raw_bpe))
        t0 = time.perf_counter()
        _ = cpu_comp.compress_prompt(
            raw_text,
            rate=rate,
            force_tokens=["\n", "-", "[", "]", ":"],
            drop_consecutive=True,
        )
        cpu_ms.append(round((time.perf_counter() - t0) * 1000.0, 2))
    print(f"  [LLMLingua-2 | CPU n=10] p50={float(np.median(cpu_ms)):.1f}ms | range=[{min(cpu_ms):.1f}, {max(cpu_ms):.1f}]ms", flush=True)

    all_recs = [json.loads(ln) for ln in OUT_JSONL.read_text(encoding="utf-8").splitlines() if ln.strip()]
    all_ms = np.array([r["compress_ms"] for r in all_recs], dtype=float)
    all_tok = np.array([r["comp_bpe_tokens"] for r in all_recs], dtype=float)
    stats = {
        "model": "microsoft/llmlingua-2-bert-base-multilingual-cased-meetingbank",
        "protocol": "single-string str_rate = min(1.0, 3450 / raw_bpe), force_tokens=['\\n','-','[',']',':'], drop_consecutive=True",
        "gpu_device": dev_name,
        "n": len(all_recs),
        "gpu_mean_ms": round(float(np.mean(all_ms)), 2),
        "gpu_p50_ms": round(float(np.percentile(all_ms, 50)), 2),
        "gpu_p90_ms": round(float(np.percentile(all_ms, 90)), 2),
        "gpu_p95_ms": round(float(np.percentile(all_ms, 95)), 2),
        "gpu_p99_ms": round(float(np.percentile(all_ms, 99)), 2),
        "cpu_device": "Intel Core i9-13900HX (PyTorch CPU)",
        "cpu_sample_n": len(cpu_ms),
        "cpu_sample_ms": cpu_ms,
        "cpu_p50_ms": round(float(np.median(cpu_ms)), 2),
        "cpu_mean_ms": round(float(np.mean(cpu_ms)), 2),
        "bpe_p50": round(float(np.percentile(all_tok, 50)), 1),
        "bpe_p95": round(float(np.percentile(all_tok, 95)), 1),
        "bpe_max": int(np.max(all_tok)),
        "bpe_over_3600": int(np.sum(all_tok > 3600)),
    }
    (OUT_DIR / "compression_stats.json").write_text(json.dumps(stats, indent=2), encoding="utf-8")
    print("\n=== LLMLINGUA-2 COMPRESSION COMPLETE ===", flush=True)
    print(json.dumps(stats, indent=2), flush=True)


if __name__ == "__main__":
    main()
