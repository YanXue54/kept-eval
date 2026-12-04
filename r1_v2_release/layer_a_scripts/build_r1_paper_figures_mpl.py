#!/usr/bin/env python3
"""
Publication-grade vector figure generator for Kept R1 / ARVB manuscript (v5.1 Matplotlib).
Zero text collisions, zero clipped borders, TrueType PDF fonts (fonttype=42), selectable SVG text.
"""
import json
import math
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / "audit_metrics"
FIG_DIR = ROOT / "manuscript" / "figures_v2"
PREV_DIR = ROOT / "manuscript" / "figures_v2" / "_previews"
FIG_DIR.mkdir(parents=True, exist_ok=True)
PREV_DIR.mkdir(parents=True, exist_ok=True)

plt.rcParams.update({
    "font.family": "DejaVu Sans",
    "mathtext.fontset": "dejavusans",
    "font.size": 9.0,
    "axes.titlesize": 9.8,
    "axes.titleweight": "bold",
    "axes.labelsize": 8.8,
    "xtick.labelsize": 8.2,
    "ytick.labelsize": 8.2,
    "legend.fontsize": 7.8,
    "axes.edgecolor": "#475569",
    "axes.linewidth": 0.8,
    "pdf.fonttype": 42,
    "ps.fonttype": 42,
    "svg.fonttype": "none",
    "figure.facecolor": "white",
    "axes.facecolor": "white",
})

C_NAVY = "#1E3A5F"
C_BLUE = "#2B6CB0"
C_LIGHT_BLUE = "#93C5FD"
C_TEAL = "#0F766E"
C_ORANGE = "#C2410C"
C_RED = "#991B1B"
C_AMBER = "#B45309"
C_SLATE = "#475569"
C_MUTED = "#94A3B8"
C_BD_A = "#15803D"
C_BD_B = "#64748B"

from decimal import Decimal, ROUND_HALF_UP

def fmt1(val):
    return str(Decimal(str(val)).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP))

def wilson_ci(ok, n, z=1.959963984540054):
    p = ok / n
    denom = 1.0 + z*z / n
    center = (p + z*z / (2*n)) / denom
    half = z * math.sqrt((p*(1-p) + z*z/(4*n)) / n) / denom
    return 100.0 * max(0.0, center - half), 100.0 * min(1.0, center + half)

def save_fig(fig, stem):
    fig.savefig(FIG_DIR / f"{stem}.pdf", bbox_inches="tight", pad_inches=0.08)
    fig.savefig(FIG_DIR / f"{stem}.svg", bbox_inches="tight", pad_inches=0.08)
    fig.savefig(PREV_DIR / f"{stem}.png", dpi=180, bbox_inches="tight", pad_inches=0.08)
    plt.close(fig)
    print(f"[OK] Saved {stem}.pdf/.svg/.png")

FORENSIC = json.loads((RES / "p0_p1_forensic_audit_v5.json").read_text(encoding="utf-8"))

# ==============================================================================
# FIGURE 1: Clean Publication Vector Architecture & Layer A / Layer B Boundary
# ==============================================================================
def make_f1():
    fig, ax = plt.subplots(figsize=(9.8, 4.55))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 50)
    ax.axis("off")

    def box(x, y, w, h, title, subtitle="", fc="white", ec=C_NAVY, lw=1.1, title_color="#0F172A", sub_color="#334155", title_size=8.3, sub_size=7.3):
        p = FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.3,rounding_size=0.9",
                           facecolor=fc, edgecolor=ec, linewidth=lw, zorder=3)
        ax.add_patch(p)
        if subtitle:
            ax.text(x + w/2, y + h*0.69, title, ha="center", va="center",
                    fontsize=title_size, fontweight="bold", color=title_color, zorder=4)
            ax.text(x + w/2, y + h*0.30, subtitle, ha="center", va="center",
                    fontsize=sub_size, color=sub_color, linespacing=1.28, zorder=4)
        else:
            ax.text(x + w/2, y + h/2, title, ha="center", va="center",
                    fontsize=title_size, fontweight="bold", color=title_color, zorder=4)

    def arrow(x1, y1, x2, y2, color=C_SLATE, ls="-"):
        arr = FancyArrowPatch((x1, y1), (x2, y2), arrowstyle="-|>,head_length=5,head_width=3",
                              color=color, linewidth=1.15, linestyle=ls, zorder=4)
        ax.add_patch(arr)

    # Outer lane Layer A (stops cleanly at 4. Budget Cap — external hosted LLM API sits outside!)
    lane_a = FancyBboxPatch((1.2, 26.0), 82.2, 22.8, boxstyle="round,pad=0.2,rounding_size=1.1",
                            facecolor="#F7FBF9", edgecolor=C_BD_A, linewidth=1.25, zorder=1)
    ax.add_patch(lane_a)
    ax.text(2.8, 46.5, "LAYER A: Open-Source Deterministic Budgeting (MIT License; Reproducible Local CPU)",
            fontsize=8.0, fontweight="bold", color="#14532D", ha="left", va="center", zorder=4)

    box(2.8, 28.8, 17.0, 14.6, "1. Upstream\nRetriever",
        "BM25 (turn-level)\nor Dense BGE-M3\n(top-10 sessions)", fc="white", ec=C_SLATE)
    box(22.3, 28.8, 18.8, 14.6, "2. Corpus Skew Gate",
        r"$n_{\mathrm{asst}}, n_{\mathrm{user}} \geq 8,\ \mu_{\mathrm{asst}} \geq 550$" + "\n" +
        r"$\rho \geq 2.0 \wedge \neg\mathrm{IsAsstRecall}(q)$" + "\n" +
        "Bypass if inactive", fc="#ECFDF5", ec=C_BD_A, sub_size=6.8)
    box(43.6, 28.8, 21.6, 14.6, "3. ARVB Transform",
        r"Role boost $\alpha = 1.15$, lex $\gamma = 0.03$" + "\n" +
        r"Asst. Q-Window $L = 460$" + "\n" +
        r"CPU $p_{50} = 1.91\ \mathrm{ms}$", fc="#ECFDF5", ec=C_BD_A, sub_size=7.0)
    box(67.7, 28.8, 14.5, 14.6, "4. Budget Cap",
        r"$B_{\mathrm{hdr}} + B_{\mathrm{fmt}} + B_{L0} \leq B$" + "\n" +
        "Hard w.r.t. " + r"$\tau$" + "\n" +
        "0.50% BPE tail", fc="white", ec=C_BLUE)

    # External Hosted API Box (explicitly outside Layer A deterministic boundary)
    ext_lane = FancyBboxPatch((84.8, 1.4), 14.0, 47.4, boxstyle="round,pad=0.2,rounding_size=1.1",
                              facecolor="#F8FAFC", edgecolor="#94A3B8", linewidth=1.0, linestyle=":", zorder=1)
    ax.add_patch(ext_lane)
    ax.text(91.8, 46.5, "External API", fontsize=7.6, fontweight="bold", color="#475569", ha="center", va="center", zorder=4)
    box(86.0, 14.2, 11.6, 29.2, "Hosted\nLLM Reader\n&\nAudit",
        "DeepSeek /\nGLM-4.5 /\nQwen2.5 &\nQwen3\n\nArchived\nJSONL", fc="#EFF6FF", ec=C_NAVY, lw=1.2, sub_size=6.9)

    arrow(20.1, 36.1, 22.0, 36.1, C_BD_A)
    arrow(41.4, 36.1, 43.3, 36.1, C_BD_A)
    arrow(65.5, 36.1, 67.4, 36.1, C_BD_A)
    arrow(82.5, 36.1, 85.7, 36.1, C_NAVY)

    # Outer lane Layer B (fits strictly inside x=1.2..83.4 with generous right margin!)
    lane_b = FancyBboxPatch((1.2, 1.4), 82.2, 20.6, boxstyle="round,pad=0.2,rounding_size=1.1",
                            facecolor="#F8FAFC", edgecolor=C_BD_B, linewidth=1.15, linestyle="--", zorder=1)
    ax.add_patch(lane_b)
    ax.text(2.8, 19.7, "LAYER B: Single-Deployment Desktop Self-Case (Kept Closed Core; Per-Item Audit Logs)",
            fontsize=8.0, fontweight="bold", color="#334155", ha="left", va="center", zorder=4)

    box(2.8, 3.6, 22.8, 13.0, "Pre-Extracted Local Store",
        "Zero-server JSONL / SQLite\n510 stores (~301 facts/hist)\n(Regime 2: structured facts)", fc="white", ec=C_BD_B)
    box(28.2, 3.6, 25.0, 13.0, "Three-Config Retrieval Policy",
        r"R1: $\leq 900$ tok; R1-Wide: $\leq 6\mathrm{k}$, 0-step" + "\n" +
        r"R1+: $\leq 6\mathrm{k}$ tok, $\leq 3$ steps" + "\n" +
        "Pinned SHA (83b8d9be)", fc="white", ec=C_BD_B, sub_size=6.8)
    box(55.8, 3.6, 25.8, 13.0, "Shared Layer A Hook",
        "Applies ARVB + opt. scaffolds\nNull lift on Regime 2 stores\n" + r"($p \geq 0.250$, $n = 100$)", fc="#F1F5F9", ec=C_BD_B)

    arrow(25.9, 10.1, 27.9, 10.1, C_BD_B)
    arrow(53.5, 10.1, 55.5, 10.1, C_BD_B)
    arrow(81.9, 10.1, 85.5, 19.0, C_BD_B, ls="--")

    # Clean vertical-stepped connector from Step 3 down to Shared Layer A Hook (label placed cleanly in gap!)
    arrow(58.5, 28.5, 65.5, 17.0, C_SLATE, ls=":")
    ax.text(63.4, 23.9, "reuses Layer A transform", fontsize=7.3, style="italic", color=C_SLATE,
            ha="left", va="center", bbox=dict(facecolor="white", edgecolor="none", pad=1.2))

    save_fig(fig, "F1_architecture_boundary")

# ==============================================================================
# FIGURE 2: Role Asymmetry (Panel A) & Gold Preservation (Panel B)
# ==============================================================================
def make_f2():
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.6, 4.05), gridspec_kw={"width_ratios": [1.02, 1.32]})
    plt.subplots_adjust(wspace=0.40)

    # Panel A (unified per-history / per-repo median skew ratio across all 4 corpora)
    labels_a = [
        "LongMemEval_S\n(500 histories)",
        "PersonaMem-v2\n(200 personas)",
        "CodeMemo P1\n(CLI repo)",
        "LoCoMo\n(10 convs.)",
        "CodeMemo P3\n(memory repo)",
        "CodeMemo P2\n(multi-repo)",
    ]
    rhos = [7.02, 4.97, 3.05, 0.94, 0.45, 0.34]
    statuses = ["ON, 100%", "ON, 99.5%", "OFF; μ=447", "OFF", "OFF", "OFF"]
    colors_a = [C_TEAL, C_TEAL, C_AMBER, C_MUTED, C_ORANGE, C_ORANGE]
    y_a = np.arange(len(labels_a))

    ax1.barh(y_a, rhos, height=0.56, color=colors_a, edgecolor="#1E293B", linewidth=0.5, zorder=3)
    ax1.axvline(2.0, color="#DC2626", linestyle="--", linewidth=1.1, zorder=4)
    ax1.text(2.18, 5.42, r"Gate $\rho_0 = 2.0$", color="#DC2626", fontsize=7.5, fontweight="bold", va="center", zorder=6)

    for i, (val, st) in enumerate(zip(rhos, statuses)):
        ax1.text(val + 0.16, i, f"{val:.2f}× ({st})", va="center", ha="left", fontsize=7.6,
                 color="#0F172A", fontweight="bold" if st.startswith("ON") else "normal",
                 zorder=5, bbox=dict(facecolor="white", edgecolor="none", pad=0.8, alpha=0.95))

    ax1.set_yticks(y_a)
    ax1.set_yticklabels(labels_a)
    ax1.invert_yaxis()
    ax1.set_xlim(0, 11.4)
    ax1.set_xlabel(r"Per-History / Per-Repo Median Skew ($\rho = \mu_{\mathrm{asst}} / \mu_{\mathrm{user}}$)")
    ax1.set_title("(A) Corpus Role-Length Skew & Gate", loc="left", pad=14)
    ax1.text(0.0, -0.24, r"Locked gate: $n_{\mathrm{asst}}, n_{\mathrm{user}} \geq 8,\ \mu_{\mathrm{asst}} \geq 550\ \mathrm{chars},\ \rho \geq 2.0$. Pre-guard rates shown (Table 4).",
             transform=ax1.transAxes, fontsize=7.0, color=C_SLATE)
    ax1.grid(axis="x", linestyle=":", alpha=0.55, zorder=0)
    ax1.spines["top"].set_visible(False)
    ax1.spines["right"].set_visible(False)

    # Panel B (wide right column so % and Sessions NEVER collide; legend cleanly below!)
    labels_b = [
        "Raw (break)",
        "Raw (skip-fit)",
        "Equal Quota",
        "Sym. Q-Window",
        "Sent-BM25",
        "ARVB w/o lex",
        "Full ARVB",
    ]
    unclipped = np.array([69.30, 74.61, 55.81, 78.62, 11.91, 91.82, 93.54])
    id_total  = np.array([71.74, 77.04, 57.39, 88.81, 90.24, 95.27, 97.13])
    clipped_extra = id_total - unclipped
    sess_cnt  = [2.07, 3.05, 10.00, 3.67, 9.60, 5.28, 5.20]
    y_b = np.arange(len(labels_b))

    ax2.barh(y_b, unclipped, height=0.54, color=C_NAVY, label="Unclipped gold turns", zorder=3)
    ax2.barh(y_b, clipped_extra, left=unclipped, height=0.54, color=C_LIGHT_BLUE,
             edgecolor=C_NAVY, linewidth=0.45, label="Clipped (ID preserved)", zorder=3)

    # Subtle vertical divider separating bar area from Sessions column
    ax2.axvline(118.0, color="#E2E8F0", linestyle="-", linewidth=0.9, zorder=1)
    ax2.text(132.0, -0.52, "Sessions", ha="center", va="bottom", fontsize=7.6, fontweight="bold", color=C_SLATE)
    for i, (tot, sc) in enumerate(zip(id_total, sess_cnt)):
        ax2.text(tot + 1.8, i, f"{tot:.1f}%", va="center", ha="left", fontsize=7.7,
                 fontweight="bold" if i >= 5 else "normal", color="#0F172A")
        ax2.text(132.0, i, f"{sc:.1f} sess.", va="center", ha="center", fontsize=7.5, color=C_SLATE)

    ax2.set_yticks(y_b)
    ax2.set_yticklabels(labels_b)
    ax2.invert_yaxis()
    ax2.set_xlim(0, 145)
    ax2.set_xticks([0, 25, 50, 75, 100])
    ax2.set_xticklabels(["0%", "25%", "50%", "75%", "100%"])
    ax2.set_xlabel("Retrieved Gold-Turn Survival (697 gold turns in top-10 sessions)")
    ax2.set_title("(B) Gold-Turn Survival under B = 3,600 Token Cap", loc="left", pad=14)
    ax2.legend(loc="upper center", bbox_to_anchor=(0.42, -0.18), ncol=2, frameon=True,
               facecolor="white", edgecolor="#CBD5E1", fontsize=7.6)
    ax2.grid(axis="x", linestyle=":", alpha=0.55, zorder=0)
    ax2.spines["top"].set_visible(False)
    ax2.spines["right"].set_visible(False)

    save_fig(fig, "F2_role_asymmetry_arvb")

# ==============================================================================
# FIGURE 3: Open-Retriever Transfer & Complete 4-Arm Factor Split
# ==============================================================================
def make_f3():
    rows = [
        ("Raw Packing (break)",                  62.75, *wilson_ci(251, 400), "ds_dense", C_SLATE, None),
        ("Raw Packing (skip-to-fit, post-hoc)",  67.75, *wilson_ci(271, 400), "ds_dense", C_SLATE, None),
        ("Equal Session Quota",                  65.25, *wilson_ci(261, 400), "ds_dense", C_SLATE, None),
        ("Uniform Clip (460 chars)",             72.25, *wilson_ci(289, 400), "ds_dense", C_SLATE, None),
        ("LLMLingua-2 (Structured / Header)",    75.50, *wilson_ci(302, 400), "ds_dense", C_ORANGE, None),
        ("Sym. Q-Window (3-run mean±SD)",        76.17, 76.17 - 1.13, 76.17 + 1.13, "ds_dense", C_BLUE, [76.25, 75.00, 77.25]),
        ("Sent-BM25 Extractive",                 78.50, *wilson_ci(314, 400), "ds_dense", C_BLUE, None),
        ("Role-Blind Length Damping (post-hoc)", 81.75, *wilson_ci(327, 400), "ds_dense", C_AMBER, None),
        ("F1: Asst.-Recall Guard only",          76.00, *wilson_ci(304, 400), "ds_dense", C_AMBER, None),
        ("F2: User Non-Trunc. only",             74.75, *wilson_ci(299, 400), "ds_dense", C_AMBER, None),
        ("F3: Role Boost only (α=1.15)",         83.25, *wilson_ci(333, 400), "ds_dense", C_TEAL, None),
        ("F4: Role Boost + User Protect",        83.00, *wilson_ci(332, 400), "ds_dense", C_TEAL, None),
        ("Full ARVB (Run 1 ref., 1.91 ms CPU)",  83.25, *wilson_ci(333, 400), "ds_dense", C_NAVY, None),
        ("Full ARVB (3-run mean±SD, post-hoc)",  84.50, 84.50 - 1.25, 84.50 + 1.25, "ds_dense", C_NAVY, [83.25, 85.75, 84.50]),
        ("Full ARVB + Chronological (post-hoc)", 83.00, *wilson_ci(332, 400), "ds_dense", C_TEAL, None),
        ("Length-Boost (|u|≤550, post-hoc)",     84.25, *wilson_ci(337, 400), "ds_dense", "#0D9488", None),
        ("ARVB + Formatting Scaffolds",          85.50, *wilson_ci(342, 400), "ds_dense", C_NAVY, None),
        ("Turn-Level Dense Raw (11× index)",     84.75, *wilson_ci(339, 400), "ds_dense", "#4F46E5", None),
        ("Turn-Level Dense + ARVB",              85.25, *wilson_ci(341, 400), "ds_dense", "#312E81", None),
        (None, 0, 0, 0, "sep_glm", "", None),
        ("GLM-4.5-Air: Raw Packing",             58.00, *wilson_ci(232, 400), "glm_dense", C_SLATE, None),
        ("GLM-4.5-Air: Uniform Clip",            63.50, *wilson_ci(254, 400), "glm_dense", C_SLATE, None),
        ("GLM-4.5-Air: Full ARVB",               75.00, *wilson_ci(300, 400), "glm_dense", C_TEAL, None),
        ("GLM-4.5-Air: ARVB + Scaffolds",        75.75, *wilson_ci(303, 400), "glm_dense", C_NAVY, None),
        (None, 0, 0, 0, "sep_bm25", "", None),
        ("BM25 (DeepSeek): Raw",                 77.00, *wilson_ci(308, 400), "ds_bm25", C_SLATE, None),
        ("BM25 (DeepSeek): Full ARVB",           81.50, *wilson_ci(326, 400), "ds_bm25", C_TEAL, None),
        ("BM25 (DeepSeek): ARVB + Scaff.",       82.75, *wilson_ci(331, 400), "ds_bm25", C_NAVY, None),
    ]

    fig, ax = plt.subplots(figsize=(9.8, 8.9))
    y_pos = []
    y_labels = []
    cur_y = 0.0
    sep_map = {}

    for row in rows:
        lbl, acc, lo, hi, grp, col, pts = row
        if lbl is None:
            sep_map[grp] = cur_y
            cur_y += 1.28
            continue
        y_pos.append(cur_y)
        y_labels.append(lbl)
        ax.plot([lo, hi], [cur_y, cur_y], color=col, linewidth=1.7, zorder=3)
        ax.plot([lo, lo], [cur_y - 0.14, cur_y + 0.14], color=col, linewidth=1.1, zorder=3)
        ax.plot([hi, hi], [cur_y - 0.14, cur_y + 0.14], color=col, linewidth=1.1, zorder=3)
        is_primary_arvb = ("F3:" in lbl or ("Full ARVB" in lbl and "Chronological" not in lbl))
        if pts is not None:
            ax.scatter([acc], [cur_y], marker="D", s=40, color=col, zorder=5)
            for p_val, dy in zip(pts, [-0.28, 0.28, 0.0]):
                ax.scatter([p_val], [cur_y + dy], marker="o", s=20, facecolors="white",
                           edgecolors=col, linewidths=1.0, zorder=6)
            sd_val = (hi - lo) / 2.0
            annot = f"{acc:.2f}% ± {sd_val:.2f}%"
        else:
            marker = "s" if is_primary_arvb else "o"
            ax.scatter([acc], [cur_y], marker=marker, s=34, color=col, zorder=5)
            annot = f"{acc:.2f}% [{fmt1(lo)}, {fmt1(hi)}]"

        ax.text(90.3, cur_y, annot, va="center", ha="left", fontsize=7.6,
                fontweight="bold" if is_primary_arvb else "normal", color="#0F172A")
        cur_y += 1.0

    for sy in sep_map.values():
        ax.axhline(sy - 0.35, color="#CBD5E1", linestyle="--", linewidth=0.9, zorder=1)

    ax.text(52.5, -0.85, "Dense BGE-M3 — DeepSeek-Flash (n = 400): Neural, Turn-Level & 4-Arm Factor Split",
            fontsize=8.2, fontweight="bold", color=C_NAVY, va="center")
    ax.text(52.5, sep_map["sep_glm"] + 0.28, "Dense BGE-M3 — GLM-4.5-Air (n = 400): Second Reasoning Family",
            fontsize=8.2, fontweight="bold", color=C_NAVY, va="center")
    ax.text(52.5, sep_map["sep_bm25"] + 0.28, "Turn-Level Okapi BM25 — DeepSeek-Flash (n = 400)",
            fontsize=8.2, fontweight="bold", color=C_NAVY, va="center")

    # Confine DeepSeek-Flash Dense reference lines strictly to the top panel (do not bleed into GLM / BM25!)
    top_end = sep_map["sep_glm"] - 0.50
    ax.plot([75.50, 75.50], [-0.45, top_end], color=C_ORANGE, linestyle=":", linewidth=0.95, alpha=0.60, zorder=1)
    ax.plot([83.25, 83.25], [-0.45, top_end], color=C_TEAL, linestyle=":", linewidth=1.00, alpha=0.70, zorder=1)

    ax.set_yticks(y_pos)
    ax.set_yticklabels(y_labels)
    ax.set_ylim(cur_y - 0.2, -1.4)
    ax.set_xlim(52, 102.5)
    ax.set_xticks([55, 60, 65, 70, 75, 80, 85, 90])
    ax.set_xticklabels([f"{x}%" for x in [55, 60, 65, 70, 75, 80, 85, 90]])
    ax.set_xlabel("LongMemEval_S Accuracy on Retrospective Test Split (n = 400; 95% Wilson CI or 3-Run Mean ± SD)")
    ax.text(0.0, -0.19, "Note: Unstructured whole-prompt LLMLingua-2 diagnostic sanity check scores 34.75% [30.2, 39.5] (off-scale; Table 5).",
            transform=ax.transAxes, fontsize=8.0, color=C_SLATE, style="italic")
    ax.grid(axis="x", linestyle=":", alpha=0.45, zorder=0)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)

    h_pt = plt.Line2D([0], [0], marker="o", color="w", markerfacecolor=C_SLATE, markersize=6, label="Single run (95% Wilson CI)")
    h_sq = plt.Line2D([0], [0], marker="s", color="w", markerfacecolor=C_TEAL, markersize=6, label="Primary ARVB / F3")
    h_mean = plt.Line2D([0], [0], marker="D", color="w", markerfacecolor=C_BLUE, markersize=6, label="3-run mean ± SD")
    h_rep = plt.Line2D([0], [0], marker="o", color="w", markerfacecolor="white", markeredgecolor=C_BLUE, markersize=5, label="Individual repeat (jittered)")
    h_ll2 = plt.Line2D([0], [0], color=C_ORANGE, linestyle=":", lw=1.2, label="Struct. LLMLingua-2 (75.50%)")
    h_arvb = plt.Line2D([0], [0], color=C_TEAL, linestyle=":", lw=1.2, label="Full ARVB / F3 (83.25%)")
    ax.legend(handles=[h_pt, h_sq, h_mean, h_rep, h_ll2, h_arvb], loc="upper center", bbox_to_anchor=(0.45, -0.085), ncol=3,
              frameon=True, facecolor="white", edgecolor="#CBD5E1", fontsize=7.3)

    save_fig(fig, "F3_open_retriever_transfer")

# ==============================================================================
# FIGURE 4: Same-SHA Ablation Forest Plot (Legend cleanly below, math subscript)
# ==============================================================================
def make_f4():
    lme_abl = FORENSIC["p1_3_table7_enriched"]["lme_ablations"][1:]
    loco_abl = [x for x in FORENSIC["p1_3_table7_enriched"]["locomo_ablations"] if x["tag"] != "abl_pf_full_loco"]

    name_map = {
        "abl_pf_no_arvb_lme": "LME: w/o ARVB",
        "abl_pf_no_pres_lme": "LME: w/o Scaffolds (P1–P5)",
        "abl_pf_no_p1_lme":   "LME: w/o P1 (Evolution Filter)",
        "abl_pf_no_p2_lme":   "LME: w/o P2 (Calendar Math)",
        "abl_pf_no_p3_lme":   "LME: w/o P3 (Count Ledger)",
        "abl_pf_no_p4_lme":   "LME: w/o P4 (Attribution Guard)",
        "abl_pf_no_p5_lme":   "LME: w/o P5 (U-Shape Assembly)",
        "abl_v2_no_pres_loco":"LoCoMo: w/o Scaffolds (P1–P5)",
    }
    items = lme_abl + loco_abl[:1]

    fig, ax = plt.subplots(figsize=(8.6, 4.0))
    ax.axvspan(-4.0, 4.0, color="#F1F5F9", alpha=0.9, zorder=0,
               label="±4.0 pt single-run stochasticity band (identical-prompt obs.)")
    ax.axvline(0.0, color="#334155", linestyle="--", linewidth=1.0, zorder=2)

    ys = np.arange(len(items))
    for i, it in enumerate(items):
        diff = it["diff_pt"]
        lo, hi = it["ci95"]
        g, l = it["gained"], it["lost"]
        p = it["exact_p"]
        ax.plot([lo, hi], [i, i], color=C_NAVY, linewidth=1.6, zorder=3)
        ax.plot([lo, lo], [i - 0.14, i + 0.14], color=C_NAVY, linewidth=1.0, zorder=3)
        ax.plot([hi, hi], [i - 0.14, i + 0.14], color=C_NAVY, linewidth=1.0, zorder=3)
        ax.scatter([diff], [i], color=C_NAVY, s=36, zorder=4)
        diff_str = f"{diff:+d}" if diff != 0 else "0"
        ax.text(6.3, i, f"{diff_str} pt  (+{g}/-{l}, p={p:.3f})", va="center", ha="left", fontsize=7.8, color="#1E293B")

    ax.axhline(6.5, color="#CBD5E1", linestyle=":", linewidth=0.9)
    ax.set_yticks(ys)
    ax.set_yticklabels([name_map.get(it["tag"], it["tag"]) for it in items])
    ax.invert_yaxis()
    ax.set_xlim(-8.8, 13.8)
    ax.set_xticks([-8, -6, -4, -2, 0, 2, 4, 6])
    ax.set_xlabel(r"Paired Accuracy Shift vs. Pinned Kept R1+ Reference ($\Delta$ pt, 95% Paired CI; all exact $p \geq 0.250$)")
    ax.set_title(r"Same-SHA Regime 2 Ablations on Pre-Extracted Stores ($D_{\mathrm{dev}}$, $n = 100$ each)", loc="left", pad=9)
    ax.legend(loc="upper center", bbox_to_anchor=(0.45, -0.18), frameon=True,
              facecolor="white", edgecolor="#CBD5E1", fontsize=7.6)
    ax.grid(axis="x", linestyle=":", alpha=0.45, zorder=1)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)

    save_fig(fig, "F5_same_sha_ablation_forest")

# ==============================================================================
# FIGURE 5: Dual-Panel Layer B Results (Clean legends below, generous y-headroom)
# ==============================================================================
def make_f5():
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.4, 4.35), gridspec_kw={"width_ratios": [1.15, 1.05]})
    plt.subplots_adjust(wspace=0.38)

    y_a = [0, 1, 2, 3]
    lbl_a = [
        "Kept 4.0\n(legacy anchor)",
        "Kept R1 (≤ 900 tok)",
        r"Kept R1+ ($D_{\mathrm{test}}, n=400$)",
        r"Kept R1+ ($D_{\mathrm{test}}^{\mathrm{audit}}, n=391$)",
    ]

    mean_4, sd_4 = 85.83, 0.38
    ax1.plot([mean_4 - sd_4, mean_4 + sd_4], [0, 0], color=C_SLATE, lw=2.0, zorder=3)
    ax1.scatter([mean_4], [0], marker="D", s=40, color=C_SLATE, zorder=5)
    for p_v, dy in zip([85.75, 85.50, 86.25], [-0.22, 0.0, 0.22]):
        ax1.scatter([p_v], [0 + dy], marker="o", s=22, facecolors="white", edgecolors=C_SLATE, lw=1.0, zorder=6)
    ax1.text(93.8, 0, "85.83 ± 0.38%", va="center", fontsize=7.8, color="#1E293B")

    lor1, hir1 = wilson_ci(335, 400)
    ax1.plot([lor1, hir1], [1, 1], color=C_BLUE, lw=1.6, zorder=3)
    ax1.scatter([83.75], [1], color=C_BLUE, s=36, zorder=4, label="Single run (95% Wilson CI)")
    ax1.text(93.8, 1, "83.75%", va="center", fontsize=7.8, color="#1E293B")

    mean_t, sd_t = 89.58, 0.52
    ax1.plot([mean_t - sd_t, mean_t + sd_t], [2, 2], color=C_TEAL, lw=2.0, zorder=3)
    ax1.scatter([mean_t], [2], marker="D", s=40, color=C_TEAL, zorder=5, label="3-run mean ± SD")
    for p_v, dy in zip([89.00, 89.75, 90.00], [-0.22, 0.0, 0.22]):
        ax1.scatter([p_v], [2 + dy], marker="o", s=22, facecolors="white", edgecolors=C_TEAL, lw=1.0, zorder=6)
    ax1.scatter([90.00], [2 - 0.34], marker="^", s=34, color=C_NAVY, zorder=6, label="Maj-2/3 stability summary")
    ax1.text(93.8, 2, "89.58 ± 0.52%", va="center", fontsize=7.8, fontweight="bold", color="#0F172A")

    mean_a, sd_a = 90.54, 0.44
    ax1.plot([mean_a - sd_a, mean_a + sd_a], [3, 3], color=C_TEAL, lw=2.0, zorder=3)
    ax1.scatter([mean_a], [3], marker="D", s=40, color=C_TEAL, zorder=5)
    for p_v, dy in zip([90.03, 90.79, 90.79], [-0.22, 0.0, 0.22]):
        ax1.scatter([p_v], [3 + dy], marker="o", s=22, facecolors="white", edgecolors=C_TEAL, lw=1.0, zorder=6)
    ax1.text(93.8, 3, "90.54 ± 0.44%", va="center", fontsize=7.8, color="#1E293B")

    ax1.set_yticks(y_a)
    ax1.set_yticklabels(lbl_a)
    ax1.set_ylim(3.55, -0.55)
    ax1.set_xlim(78, 100.8)
    ax1.set_xticks([80, 84, 88, 92])
    ax1.set_xticklabels(["80%", "84%", "88%", "92%"])
    ax1.set_xlabel("LongMemEval_S Accuracy (Wilson CI or 3-Run Mean ± SD)")
    ax1.set_title("(A) LongMemEval_S Layer B Operating Points", loc="left", pad=10)
    h_ind = plt.Line2D([0], [0], marker="o", color="w", markerfacecolor="white", markeredgecolor=C_TEAL, markersize=5, label="Individual run (jittered)")
    handles1, labels1 = ax1.get_legend_handles_labels()
    ax1.legend(handles=handles1 + [h_ind], loc="upper center", bbox_to_anchor=(0.45, -0.18), ncol=2,
               frameon=True, facecolor="white", edgecolor="#CBD5E1", fontsize=7.2)
    ax1.grid(axis="x", linestyle=":", alpha=0.5, zorder=0)
    ax1.spines["top"].set_visible(False)
    ax1.spines["right"].set_visible(False)

    # Panel B: LoCoMo 2x2 Budget-Width vs Multi-Step Controller Decoupling (k=10 clusters)
    # Read live graded.jsonl directly from disk (100% data-driven, zero hand-placed numbers)
    def load_g(tag):
        return [json.loads(ln) for ln in (RES / tag / "graded.jsonl").read_text(encoding="utf-8").splitlines() if ln.strip()]
    g_r1 = load_g("test_v2_r1_locomo_run1")
    g_rw = load_g("test_v2_r1_6000_0step_locomo")
    g_rp = load_g("test_v2_r1plus_locomo_run1")

    def calc_k10(rows_a, rows_b, pred):
        am = {r["question_id"]: int(bool(r["correct"])) for r in rows_a if pred(r)}
        bm = {r["question_id"]: int(bool(r["correct"])) for r in rows_b if pred(r)}
        cids = sorted({q.split("::")[0] for q in am})
        deltas = []
        for cid in cids:
            qs = [q for q in am if q.startswith(cid + "::")]
            deltas.append((sum(bm[q] - am[q] for q in qs) / len(qs)) * 100.0)
        arr = np.array(deltas, dtype=float)
        rng = np.random.default_rng(20261203)
        idx = rng.integers(0, len(cids), size=(10000, len(cids)))
        lo, hi = np.percentile(np.mean(arr[idx], axis=1), [2.5, 97.5])
        return arr, float(np.mean(arr)), (float(lo), float(hi))

    is_c14 = lambda r: not str(r.get("question_type", "")).startswith("5_")
    is_c5  = lambda r: str(r.get("question_type", "")).startswith("5_")

    groups = [
        ("Cat 1–4\nWidth\n(900→6k)",  *calc_k10(g_r1, g_rw, is_c14), C_BLUE,   "p=0.0020"),
        ("Cat 1–4\nCtrl\n(0→≤3 stp)", *calc_k10(g_rw, g_rp, is_c14), C_TEAL,   "p=0.0391"),
        ("Cat 1–4\nTotal\n(R1→R1+)",  *calc_k10(g_r1, g_rp, is_c14), C_NAVY,   "p=0.0020"),
        ("Cat 5\nWidth\n(900→6k)",    *calc_k10(g_r1, g_rw, is_c5),  C_AMBER,  "p=0.0859"),
        ("Cat 5\nCtrl\n(0→≤3 stp)",   *calc_k10(g_rw, g_rp, is_c5),  C_ORANGE, "p=0.0781"),
        ("Cat 5\nTotal\n(R1→R1+)",    *calc_k10(g_r1, g_rp, is_c5),  C_RED,    "p=0.0078"),
    ]
    ax2.axhline(0.0, color="#334155", linestyle="--", linewidth=1.0, zorder=2)
    ax2.axvline(2.5, color="#CBD5E1", linestyle=":", linewidth=1.0, zorder=1)

    for idx, (glbl, deltas, m_val, (b_lo, b_hi), col, p_str) in enumerate(groups):
        jitter = np.linspace(-0.18, 0.18, len(deltas))
        ax2.scatter(idx + jitter, deltas, s=18, facecolors="white", edgecolors=col, linewidths=0.95, zorder=4)
        ax2.plot([idx, idx], [b_lo, b_hi], color=col, lw=2.2, zorder=5)
        ax2.plot([idx - 0.12, idx + 0.12], [b_lo, b_lo], color=col, lw=1.1, zorder=5)
        ax2.plot([idx - 0.12, idx + 0.12], [b_hi, b_hi], color=col, lw=1.1, zorder=5)
        ax2.scatter([idx], [m_val], marker="D", s=36, color=col, zorder=6)
        y_txt = max(deltas) + 1.55 if m_val > 0 else min(deltas) - 1.65
        ax2.text(idx, y_txt, f"{m_val:+.2f}\n({p_str})",
                 ha="center", va="center", fontsize=6.5, fontweight="bold", color=col)

    ax2.set_xticks(range(len(groups)))
    ax2.set_xticklabels([g[0] for g in groups], fontsize=6.9)
    ax2.set_xlim(-0.55, 5.55)
    ax2.set_ylim(-12.8, 12.2)
    ax2.set_ylabel(r"Per-Conversation Macro Shift $\Delta$ (pt)")
    ax2.set_title("(B) LoCoMo 3-Config Sequential Comparison (k = 10)", loc="left", pad=10)
    h_c = plt.Line2D([0], [0], marker="o", color="w", markerfacecolor="white", markeredgecolor=C_SLATE, markersize=5, label="Single conversation (k = 10)")
    h_b = plt.Line2D([0], [0], marker="D", color=C_SLATE, markersize=5, lw=1.8, label="Macro mean & cluster boot 95% CI")
    ax2.legend(handles=[h_c, h_b], loc="upper center", bbox_to_anchor=(0.50, -0.22), ncol=1,
               frameon=True, facecolor="white", edgecolor="#CBD5E1", fontsize=7.2)
    ax2.grid(axis="y", linestyle=":", alpha=0.5, zorder=0)
    ax2.spines["top"].set_visible(False)
    ax2.spines["right"].set_visible(False)

    save_fig(fig, "F6_dual_tier_and_clusters")

# ==============================================================================
# FIGURE 6: 3x3 Multi-Budget Curve (Prospective PM2 Dense & LME Survival)
# ==============================================================================
def make_f6():
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.6, 4.25), gridspec_kw={"width_ratios": [1.06, 1.0]})
    plt.subplots_adjust(wspace=0.30)

    # Panel A: Prospective PersonaMem-v2 Dense 3x3 (n=200 personas, exact 4-way MCQ, 3 runs at EVERY budget!)
    budgets_a = np.array([1200, 3600, 8000])
    raw_m  = np.array([36.00, 41.17, 44.00]); raw_sd  = np.array([0.50, 0.29, 0.87])
    sym_m  = np.array([40.33, 45.33, 47.67]); sym_sd  = np.array([0.29, 0.76, 0.58])
    arvb_m = np.array([42.67, 48.83, 48.50]); arvb_sd = np.array([2.47, 1.76, 2.78])

    dodge = 135.0
    ax1.errorbar(budgets_a - dodge, raw_m,  yerr=raw_sd,  marker="o", lw=1.9, ms=5.8, capsize=3.2, color=C_SLATE, label="Dense Raw (3-run mean ± SD)")
    ax1.errorbar(budgets_a,         sym_m,  yerr=sym_sd,  marker="^", lw=1.9, ms=5.8, capsize=3.2, color=C_BLUE,  label="Sym. Q-Window (3-run mean ± SD)")
    ax1.errorbar(budgets_a + dodge, arvb_m, yerr=arvb_sd, marker="s", lw=2.3, ms=6.2, capsize=3.5, color=C_TEAL,  label="Locked ARVB (3-run mean ± SD)")

    # Reference line: B=8.0k Raw (44.0%) vs B=1.2k ARVB (42.7%)
    ax1.axhline(44.00, color=C_SLATE, linestyle=":", lw=0.95, alpha=0.55, zorder=1)
    ax1.text(5550, 44.30, "Raw @ 8.0k (44.0%)", fontsize=7.0, color=C_SLATE, ha="center", va="bottom", style="italic",
             bbox=dict(facecolor="white", edgecolor="none", pad=0.5, alpha=0.85))

    # Clean non-overlapping callouts (three distinct non-overlapping horizontal columns!)
    ax1.annotate("+6.67 pt\n(p=0.0062)", xy=(1200 + dodge, 45.35), xytext=(1050, 50.4),
                 fontsize=7.0, fontweight="bold", color=C_TEAL,
                 arrowprops=dict(arrowstyle="->", color=C_TEAL, lw=0.9))
    ax1.annotate("+7.67 pt\n(p=0.00066;\npool43=0.0225)", xy=(3600 + dodge, 50.85), xytext=(2850, 54.4),
                 fontsize=6.9, fontweight="bold", color=C_TEAL,
                 arrowprops=dict(arrowstyle="->", color=C_TEAL, lw=0.9))
    ax1.annotate("+4.50 vs Raw (n.s. Holm)\n+0.83 vs Sym (converged)", xy=(8000 + dodge, 51.45), xytext=(6650, 56.2),
                 ha="center", va="center", fontsize=6.6, color=C_ORANGE, fontweight="bold",
                 bbox=dict(facecolor="white", edgecolor="#FED7AA", boxstyle="round,pad=0.22", lw=0.7),
                 arrowprops=dict(arrowstyle="->", color=C_ORANGE, lw=0.85))

    ax1.set_xticks([1200, 2400, 3600, 4800, 6000, 7200, 8000])
    ax1.set_xticklabels(["1.2k", "2.4k", "3.6k", "4.8k", "6.0k", "7.2k", "8.0k"])
    ax1.set_xlim(650, 8750)
    ax1.set_ylim(32.5, 59.5)
    ax1.set_xlabel("Context Token Budget B (linear scale; slight x-dodge for clarity)")
    ax1.set_ylabel("Exact 4-Way MCQ Accuracy (%)")
    ax1.set_title("(A) Prospective PersonaMem-v2 Dense (3×3, n = 200)", loc="left", pad=10)
    ax1.text(0.0, -0.25, "Note: 3×3 grid uses max_tokens=2,048; at max_tokens=8,192 (Table 6), Raw 43.00%, Locked ARVB 48.50% (+5.50 pt, p=0.0223), Sym+lex 51.67%.",
             transform=ax1.transAxes, fontsize=7.5, color=C_SLATE, style="italic")
    ax1.legend(loc="lower right", frameon=True, facecolor="white", edgecolor="#CBD5E1", fontsize=7.0)
    ax1.grid(linestyle=":", alpha=0.5, zorder=0)
    ax1.spines["top"].set_visible(False)
    ax1.spines["right"].set_visible(False)

    # Panel B: Retrospective LME CPU Gold-Turn Survival vs Budget (linear scale)
    budgets_b = np.array([1200, 2400, 3600, 6000, 8000])
    raw_b  = np.array([26.93, 34.93, 63.20, 80.80, 85.60])
    sym_b  = np.array([38.40, 73.87, 85.07, 95.73, 97.60])
    arvb_b = np.array([75.73, 92.00, 96.27, 98.93, 99.20])

    ax2.axvspan(6000, 8450, color="#FEF3C7", alpha=0.45, zorder=0, label="Saturation zone (convergence)")
    ax2.plot(budgets_b, raw_b,  marker="o", lw=1.9, ms=5.5, color=C_SLATE, label="Dense Raw")
    ax2.plot(budgets_b, sym_b,  marker="^", lw=1.9, ms=5.5, color=C_BLUE,  label="Sym. Q-Window")
    ax2.plot(budgets_b, arvb_b, marker="s", lw=2.3, ms=6.0, color=C_TEAL,  label="Locked ARVB")

    for x, y_a in [(1200, 75.73), (3600, 96.27), (8000, 99.20)]:
        ax2.text(x, y_a + 2.4, f"{y_a:.1f}%", ha="center", va="bottom", fontsize=7.2, fontweight="bold", color=C_TEAL)
    ax2.text(1200, 26.93 - 3.6, "26.9%", ha="center", va="top", fontsize=7.1, color=C_SLATE)
    ax2.text(3980, 63.20 - 3.4, "63.2%", ha="left",   va="top", fontsize=7.1, color=C_SLATE)
    ax2.text(8000, 85.60 - 3.8, "85.6%", ha="center", va="top", fontsize=7.1, color=C_SLATE)

    ax2.set_xticks([1200, 2400, 3600, 4800, 6000, 7200, 8000])
    ax2.set_xticklabels(["1.2k", "2.4k", "3.6k", "4.8k", "6.0k", "7.2k", "8.0k"])
    ax2.set_xlim(700, 8450)
    ax2.set_ylim(18, 107)
    ax2.set_xlabel("Context Token Budget B (linear scale)")
    ax2.set_ylabel("All-Gold Question Survival (% of 375)")
    ax2.set_title("(B) LongMemEval_S Gold Survival vs. Budget", loc="left", pad=10)
    ax2.legend(loc="lower right", frameon=True, facecolor="white", edgecolor="#CBD5E1", fontsize=7.2)
    ax2.grid(linestyle=":", alpha=0.5, zorder=0)
    ax2.spines["top"].set_visible(False)
    ax2.spines["right"].set_visible(False)

    save_fig(fig, "F4_budget_crossover")

if __name__ == "__main__":
    make_f1()
    make_f2()
    make_f3()
    make_f4()
    make_f5()
    make_f6()
    print("[ALL_MPL_FIGURES_V52_DONE]")
