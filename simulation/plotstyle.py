"""Shared plot style. Set SENUNO_FONTS to a folder with Source Sans 3 to use that font; otherwise a system sans is used."""
import glob
import os

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager

BLUE, INK, GREY, LIGHT = "#0077FF", "#1D1D1F", "#777777", "#D9D9DE"


def figure(w=7.2, h=3.8, n=1):
    for f in glob.glob(os.path.join(os.environ.get("SENUNO_FONTS", ""), "SourceSans3-*.ttf")):
        font_manager.fontManager.addfont(f)
    have = {f.name for f in font_manager.fontManager.ttflist}
    plt.rcParams.update({
        "font.family": "Source Sans 3" if "Source Sans 3" in have else "sans-serif", "font.size": 10.5,
        "axes.edgecolor": INK, "axes.labelcolor": INK, "text.color": INK, "xtick.color": INK, "ytick.color": INK,
        "axes.spines.top": False, "axes.spines.right": False, "axes.linewidth": 0.8, "axes.grid": True,
        "grid.color": "#ECECEF", "grid.linewidth": 0.8, "axes.axisbelow": True, "svg.fonttype": "path",
        "svg.hashsalt": "senuno", "figure.facecolor": "white", "legend.frameon": False})
    return plt.subplots(n, 1, figsize=(w, h), constrained_layout=True)


def save(fig, script, name):
    path = os.path.join(os.path.dirname(os.path.abspath(script)), name)
    fig.savefig(path, metadata={"Date": None, "Creator": None})
    plt.close(fig)
    print("plot:", os.path.basename(path))
