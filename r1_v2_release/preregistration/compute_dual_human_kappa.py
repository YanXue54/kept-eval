#!/usr/bin/env python3
"""
Compute Dual-Human Inter-Annotator Agreement (Cohen's kappa + 95% CI) and
Human-vs.-Judge Agreement for the n=100 Stratified Human Gold Audit.

Usage:
  python compute_dual_human_kappa.py human_gold_100_blind_for_annotator2.csv
  python compute_dual_human_kappa.py --self-test
"""
import csv
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


def cohen_kappa(y1, y2):
    n = len(y1)
    assert n == len(y2) and n > 0
    a = sum(1 for u, v in zip(y1, y2) if u == 1 and v == 1)
    b = sum(1 for u, v in zip(y1, y2) if u == 1 and v == 0)
    c = sum(1 for u, v in zip(y1, y2) if u == 0 and v == 1)
    d = sum(1 for u, v in zip(y1, y2) if u == 0 and v == 0)
    po = (a + d) / n
    pe = ((a + b) * (a + c) + (c + d) * (b + d)) / (n * n)
    if abs(1.0 - pe) < 1e-12:
        return {"n": n, "po": po, "pe": pe, "kappa": 1.0, "ci_lo": 1.0, "ci_hi": 1.0, "table": (a, b, c, d)}
    k = (po - pe) / (1.0 - pe)
    # Fleiss-Cohen-Everitt asymptotic standard error
    p1_1, p1_0 = (a + b) / n, (c + d) / n
    p2_1, p2_0 = (a + c) / n, (b + d) / n
    term1 = (a / n) * ((1 - (p1_1 + p2_1) * (1 - k)) ** 2) + (d / n) * ((1 - (p1_0 + p2_0) * (1 - k)) ** 2)
    term2 = ((1 - k) ** 2) * ((b / n) * ((p2_1 + p1_0) ** 2) + (c / n) * ((p1_1 + p2_0) ** 2))
    term3 = (k - pe * (1 - k)) ** 2
    var = max(0.0, (term1 + term2 - term3) / (n * ((1 - pe) ** 2)))
    se = math.sqrt(var)
    return {
        "n": n,
        "po": round(po, 4),
        "pe": round(pe, 4),
        "kappa": round(k, 4),
        "ci_lo": round(max(-1.0, k - 1.959964 * se), 4),
        "ci_hi": round(min(1.0, k + 1.959964 * se), 4),
        "table": (a, b, c, d),
    }


def fmt(res):
    return (
        f"n={res['n']} | agree={res['po']*100:.1f}% | "
        f"kappa={res['kappa']:.4f} (95% CI [{res['ci_lo']:.4f}, {res['ci_hi']:.4f}]) | "
        f"2x2(11,10,01,00)={res['table']}"
    )


def run_self_test():
    # Pure unit test of Cohen's kappa formula on synthetic toy labels
    perfect = cohen_kappa([1, 1, 0, 0, 1, 0], [1, 1, 0, 0, 1, 0])
    assert perfect["kappa"] == 1.0, perfect
    chance = cohen_kappa([1, 1, 0, 0], [1, 0, 1, 0])
    assert abs(chance["kappa"]) < 1e-9, chance
    # Verify bundled blind CSV exists and has 100 unlabelled rows (no Annotator 1 leak)
    blind_csv = HERE / "human_gold_100_blind_for_annotator2.csv"
    rows = list(csv.DictReader(blind_csv.open("r", encoding="utf-8", newline="")))
    assert len(rows) == 100, f"Expected 100 rows, got {len(rows)}"
    assert "annotator1_correct_0_or_1" not in rows[0], "Blinding leak detected!"
    assert all(r["annotator2_strict_0_or_1"] == "" for r in rows), "Expected blank template!"
    print("[SELF-TEST OK] Cohen's kappa exact math verified; 100-row blind CSV has 0 Annotator-1 leakage.")


def main():
    if "--self-test" in sys.argv:
        run_self_test()
        return
    if len(sys.argv) < 2:
        print("Usage: python compute_dual_human_kappa.py <completed_annotator2_csv>", file=sys.stderr)
        sys.exit(2)

    a2_path = Path(sys.argv[1])
    a1_path = HERE / "human_gold_100_worksheet.csv"
    key_path = HERE / "human_gold_100_key.json"

    a1_rows = {int(r["blind_idx"]): r for r in csv.DictReader(a1_path.open("r", encoding="utf-8-sig", newline=""))}
    a2_rows = {int(r["blind_idx"]): r for r in csv.DictReader(a2_path.open("r", encoding="utf-8-sig", newline=""))}
    key_data = json.loads(key_path.read_text(encoding="utf-8"))
    key_map = {int(x["blind_idx"]): x for x in (key_data if isinstance(key_data, list) else key_data.get("items", []))}

    missing = [i for i in range(1, 101) if i not in a2_rows or a2_rows[i]["annotator2_strict_0_or_1"].strip() not in ("0", "1")]
    if missing:
        print(f"ERROR: {len(missing)} rows missing valid 0/1 in annotator2_strict_0_or_1 (first 10: {missing[:10]})", file=sys.stderr)
        sys.exit(1)

    for subset_name, idxs in [
        ("ALL (n=100)", list(range(1, 101))),
        ("LongMemEval_S (n=50)", [i for i in range(1, 101) if a1_rows[i]["dataset"] == "lme"]),
        ("LoCoMo (n=50)", [i for i in range(1, 101) if a1_rows[i]["dataset"] == "locomo"]),
        ("LoCoMo Answerable", [i for i in range(1, 101) if a1_rows[i]["dataset"] == "locomo" and a1_rows[i]["unanswerable"] == "false"]),
        ("LoCoMo Cat 5 Adversarial", [i for i in range(1, 101) if a1_rows[i]["dataset"] == "locomo" and a1_rows[i]["unanswerable"] == "true"]),
    ]:
        h1 = [int(a1_rows[i]["annotator1_correct_0_or_1"]) for i in idxs]
        h2_strict = [int(a2_rows[i]["annotator2_strict_0_or_1"]) for i in idxs]
        h2_prem = [
            int(a2_rows[i]["annotator2_premise_adjusted_0_or_1"])
            if a2_rows[i].get("annotator2_premise_adjusted_0_or_1", "").strip() in ("0", "1")
            else int(a2_rows[i]["annotator2_strict_0_or_1"])
            for i in idxs
        ]
        print(f"\n=== {subset_name} ===")
        print("  H1 vs H2 (Strict)           :", fmt(cohen_kappa(h1, h2_strict)))
        print("  H1 vs H2 (Premise-Adjusted) :", fmt(cohen_kappa(h1, h2_prem)))
        if key_map and all(i in key_map and "qwen_correct" in key_map[i] for i in idxs):
            qwen = [1 if key_map[i]["qwen_correct"] else 0 for i in idxs]
            print("  H2 (Strict) vs Qwen2.5-72B  :", fmt(cohen_kappa(h2_strict, qwen)))
            print("  H2 (Premise) vs Qwen2.5-72B :", fmt(cohen_kappa(h2_prem, qwen)))


if __name__ == "__main__":
    main()
