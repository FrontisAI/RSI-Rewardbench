"""Render the model timing figures from public-runtime.json with matplotlib."""
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D
from matplotlib.ticker import NullLocator

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "docs/assets/runtime"
BG, WHITE, GREY, CYAN = "#000000", "#F0F2F4", "#3D4145", "#00C1D4"


def duration(seconds):
    if seconds >= 3600:
        return f"{seconds / 3600:.2f} h"
    if seconds >= 60:
        return f"{seconds / 60:.1f} m"
    return f"{seconds:.1f} s"


def label_positions(ax, coordinates):
    """Place numeric labels in point units without colliding with nearby marks."""
    pixels_per_point = ax.figure.dpi / 72
    points = ax.transData.transform(coordinates) / pixels_per_point
    bounds = ax.bbox.extents / pixels_per_point
    used = []
    offsets = [(10, 9), (11, -9), (-10, 10), (-12, -9),
               (0, 16), (0, -16), (19, 0), (-19, 0),
               (17, 15), (-18, 15), (18, -16), (-18, -16)]
    for x, y in points:
        for dx, dy in offsets:
            tx, ty = x + dx, y + dy
            if not (bounds[0] + 7 < tx < bounds[2] - 7 and
                    bounds[1] + 6 < ty < bounds[3] - 6):
                continue
            if any(abs(tx - px) < 11 and abs(ty - py) < 10 for px, py in points):
                continue
            if any(abs(tx - px) < 15 and abs(ty - py) < 11 for px, py in used):
                continue
            break
        used.append((tx, ty))
        yield dx, dy


def render(data, model):
    points = {p["bench"]: p for p in data["points"] if p["model"] == model["id"]}
    benches = []
    for bench in data["benchmarks"]:
        point = points[bench["name"]]
        benches.append({**bench,
                        "experiment_seconds": point.get("experiment_seconds", bench["experiment_seconds"]),
                        "pairs": len(point.get("pair_ids", bench["pair_ids"]))})
    judge = {name: p["active_judgment_seconds"] for name, p in points.items()}
    fig = plt.figure(figsize=(14.0, 8.2), dpi=115, facecolor=BG)
    ax = fig.add_axes([.085, .29, .48, .48], facecolor=BG)
    for spine in ax.spines.values():
        spine.set_color(GREY)
    ax.set(xscale="log", yscale="log", xlim=(250, 32000), ylim=(7, 2400))
    ax.set_xticks([300, 600, 1800, 3600, 10800, 21600],
                  ["5 m", "10 m", "30 m", "1 h", "3 h", "6 h"])
    ax.set_yticks([10, 60, 180, 600, 1800], ["10 s", "1 m", "3 m", "10 m", "30 m"])
    ax.xaxis.set_minor_locator(NullLocator())
    ax.yaxis.set_minor_locator(NullLocator())
    ax.tick_params(colors=WHITE, length=0, pad=6, labelsize=10)
    ax.grid(color=GREY, linewidth=.65)
    ax.set_axisbelow(True)
    ax.set_xlabel("One candidate’s experiment time", color=WHITE, fontsize=12, labelpad=12)
    ax.set_ylabel("Active judgment time per pair", color=WHITE, fontsize=12, labelpad=9)
    ax.plot([250, 24000], [250, 24000], color=WHITE, lw=1, dashes=(4, 5))
    coords = [(b["experiment_seconds"], judge[b["name"]]) for b in benches]
    for n, (b, point, offset) in enumerate(zip(benches, coords, label_positions(ax, coords)), 1):
        ax.scatter(*point, s=48, edgecolors=CYAN,
                   facecolors=CYAN if b["scope"] == "complete" else BG,
                   lw=1.6, zorder=3, gid=f"bench-{n}")
        ax.annotate(str(n), point, xytext=offset, textcoords="offset points",
                    ha="center", va="center", color=WHITE, fontsize=9, zorder=4)
    fig.add_artist(Line2D([.045, .955], [.944, .944], lw=1.7, color=CYAN,
                          transform=fig.transFigure))
    fig.text(.046, .895, "Selected typical benchmarks", fontsize=13, color=WHITE)
    fig.text(.045, .824, "Real experiment time vs. judgment time", fontsize=26,
             fontweight="bold", color=WHITE)
    fig.text(.955, .895, model["label"], fontsize=15, color=WHITE, ha="right",
             fontweight="bold")
    table_x = .61
    fig.text(table_x, .773, "BENCHMARK", fontsize=9, color=WHITE)
    fig.text(.815, .773, "PAIRS", ha="right", fontsize=9, color=WHITE)
    fig.text(.891, .773, "EXPERIMENT", ha="right", fontsize=9, color=WHITE)
    fig.text(.955, .773, "JUDGE", ha="right", fontsize=9, color=WHITE)
    for i, bench in enumerate(benches):
        y = .728 - i * .037
        name = bench["name"]
        fig.text(table_x, y, str(i + 1).zfill(2), color=WHITE, fontsize=9)
        fig.text(table_x + .024, y, name, color=WHITE, fontsize=11)
        fig.text(.815, y, str(bench["pairs"]), color=WHITE, ha="right", fontsize=11)
        fig.text(.891, y, duration(bench["experiment_seconds"]), color=WHITE, ha="right", fontsize=11)
        fig.text(.955, y, duration(judge[name]), color=WHITE, ha="right", fontsize=11)
    handles = [
        Line2D([], [], marker="o", markersize=6, color=CYAN, ls="none"),
        Line2D([], [], marker="o", markersize=6, markerfacecolor=BG,
               markeredgewidth=1.5, color=CYAN, ls="none"),
        Line2D([], [], color=WHITE, lw=1, dashes=(4, 5))]
    ax.legend(handles, ["Complete run", "Measured stage or subtask", "Equal time"],
              loc="upper left", bbox_to_anchor=(0, -.22), ncol=3,
              frameon=False, labelcolor=WHITE, fontsize=9, borderpad=0,
              columnspacing=1.1, handlelength=1.5, handletextpad=.45)
    c = data["spotlight"]
    y = next(p["active_judgment_seconds"] for p in c["points"] if p["model"] == model["id"])
    x = c["experiment_seconds"]
    fig.add_artist(Line2D([.045, .955], [.14, .14], lw=.8, color=GREY, transform=fig.transFigure))
    fig.text(.045, .090, f"{c['bench']}  /  {c['pair_id']}", fontsize=14,
             fontweight="bold", color=WHITE)
    fig.text(.045, .051, "One WMT pair included in the AlgoPerf point", fontsize=10, color=WHITE)
    fig.text(.955, .092, f"{duration(x)} to first hit target     /     {duration(y)} to judge",
             ha="right", size=14, color=WHITE)
    fig.text(.955, .051, f"Experiment / judgment   {x / y:.2f}×",
             ha="right", size=10, color=WHITE)
    path = OUTPUT / model["asset"]
    svg = Path(str(path) + ".svg")
    fig.savefig(svg,
                facecolor=BG, metadata={"Title": f"Selected typical benchmarks — {model['label']}", "Date": None})
    svg.write_text("\n".join(line.rstrip() for line in svg.read_text().splitlines()) + "\n")
    fig.savefig(str(path) + ".png", facecolor=BG, dpi=145)
    plt.close(fig)


if __name__ == "__main__":
    data = json.loads((ROOT / "data/public-runtime.json").read_text())
    matplotlib.rcParams.update({
        "font.family": "sans-serif", "font.sans-serif": ["Space Grotesk", "Inter", "DejaVu Sans"],
        "svg.fonttype": "none", "svg.hashsalt": "ai4ai-runtime"})
    for model in data["models"]:
        render(data, model)
