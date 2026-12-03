import numpy as np
import matplotlib.pyplot as plt

plt.rcParams.update({"font.family": "serif", "font.size": 9})

# 1. Matricea de confuzie (300 DPI)
cm = np.array([[54277, 1030], [6719, 17142]])
cm_pct = cm / cm.sum(axis=1, keepdims=True) * 100

fig, ax = plt.subplots(figsize=(3.5, 2.7), constrained_layout=True)
im = ax.imshow(cm_pct, cmap="Blues", vmin=0, vmax=100)

classes = ["Healthy\n(Normal)", "Queenless\n(Orfan)"]
ax.set_xticks([0, 1], labels=classes)
ax.set_yticks([0, 1], labels=classes)
ax.set_xlabel("Predicted Class", fontweight="bold")
ax.set_ylabel("Ground Truth", fontweight="bold")

for i in range(2):
    for j in range(2):
        color = "white" if cm_pct[i, j] > 55 else "black"
        ax.text(j, i, f"{cm[i, j]:,}\n({cm_pct[i, j]:.1f}%)",
                ha="center", va="center", color=color, fontweight="bold")

fig.colorbar(im, ax=ax, fraction=0.046, pad=0.04, label="Row %")
plt.savefig("fig_cm.png", dpi=300)
plt.close()

# 2. Distributia setului de date BeeTogether (300 DPI)
fig, ax = plt.subplots(figsize=(3.5, 2.2), constrained_layout=True)
bars = ax.bar(["Healthy (70.0%)", "Queenless (30.0%)"], [276530, 119306],
              color=["#2e7d32", "#c62828"], width=0.48)
ax.set_ylabel("5s Audio Segments")
ax.set_ylim(0, 325000)
ax.grid(axis="y", linestyle="--", alpha=0.4)
for b in bars:
    ax.text(b.get_x() + b.get_width()/2, b.get_height() + 8000,
            f"{int(b.get_height()):,}", ha="center", fontweight="bold")

plt.savefig("fig_dataset.png", dpi=300)
plt.close()
print("[OK] Generate fig_cm.png si fig_dataset.png")