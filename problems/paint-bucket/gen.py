# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(76_000 + i)
MAXR = 500


def emit(sr, sc, g):
    r, c = len(g), len(g[0])
    assert 1 <= r <= MAXR and 1 <= c <= MAXR
    assert all(len(row) == c and row.isalpha() and row.islower() for row in g)
    assert 1 <= sr <= r and 1 <= sc <= c
    sys.stdout.write(f"{r} {c} {sr} {sc}\n" + "\n".join(g) + "\n")


def rand(r, c, alpha, p=None):
    if p is not None:  # two colours, the first with probability p
        return ["".join(alpha[0] if rnd.random() < p else alpha[1] for _ in range(c)) for _ in range(r)]
    return ["".join(rnd.choice(alpha) for _ in range(c)) for _ in range(r)]


def snake_cols(r, c):
    # 'b' columns 0, 2, 4, ... joined alternately at the bottom and the top: one long winding path
    g = [["a"] * c for _ in range(r)]
    for x in range(0, c, 2):
        for y in range(r):
            g[y][x] = "b"
    for k, x in enumerate(range(1, c - 1, 2)):
        g[r - 1 if k % 2 == 0 else 0][x] = "b"
    return ["".join(row) for row in g]


def snake_rows(r, c):
    g = snake_cols(c, r)  # transpose
    return ["".join(g[x][y] for x in range(c)) for y in range(r)]


if i == 1:  # sample
    emit(2, 3, ["aabbc", "abbac", "cbaac", "bbbcc"])
elif i == 2:  # sample: the clicked cell is alone
    emit(1, 2, ["aba", "aaa"])
elif i == 3:  # one cell
    emit(1, 1, ["z"])
elif i == 4:  # one row, all one colour
    emit(1, 250, ["q" * MAXR])
elif i == 5:  # one column, two colours
    g = rand(MAXR, 1, "ab", 0.7)
    emit(rnd.randint(1, MAXR), 1, g)
elif i <= 8:  # small random
    r, c = rnd.randint(2, 12), rnd.randint(2, 12)
    emit(rnd.randint(1, r), rnd.randint(1, c), rand(r, c, "ab", 0.6))
elif i == 9:  # medium, three colours
    emit(50, 50, rand(100, 100, "abc"))
elif i == 10:  # max, all one colour
    emit(250, 250, ["k" * MAXR] * MAXR)
elif i == 11:  # max, winding column snake: naive relaxation needs ~1e5 sweeps
    emit(1, 1, snake_cols(MAXR, MAXR - 1))
elif i == 12:  # max, two colours, big tangled region
    emit(250, 250, rand(MAXR, MAXR, "ab", 0.65))
elif i == 13:  # max, checkerboard: region of 1
    emit(MAXR, MAXR, ["".join("ab"[(x + y) % 2] for x in range(MAXR)) for y in range(MAXR)])
else:  # max, winding row snake, clicked at its far end
    g = snake_rows(MAXR - 1, MAXR)
    emit(MAXR - 1, MAXR if g[-1][-1] == "b" else 1, g)
