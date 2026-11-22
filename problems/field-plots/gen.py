# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(87_000 + i)
MAXCELLS = 500_000


def emit(g):
    r, c = len(g), len(g[0])
    assert r >= 1 and c >= 1 and r * c <= MAXCELLS
    assert all(len(row) == c and set(row) <= {"0", "1"} for row in g)
    sys.stdout.write(f"{r} {c}\n" + "\n".join(g) + "\n")


def rand(r, c, p):
    return ["".join("1" if rnd.random() < p else "0" for _ in range(c)) for _ in range(r)]


if i == 1:  # sample
    emit(["1101", "1111", "0111"])
elif i == 2:  # sample: no good soil at all
    emit(["000", "000"])
elif i == 3:  # one cell of good soil
    emit(["1"])
elif i == 4:  # one row
    emit(["1101111011"])
elif i == 5:  # one column
    emit(list("1110111111011"))
elif i <= 9:  # small random, dense
    emit(rand(rnd.randint(2, 12), rnd.randint(2, 12), 0.75))
elif i == 10:  # medium
    emit(rand(300, 300, 0.9))
elif i == 11:  # max cells, 2 rows, almost all good (naive killer: O(r * c^2))
    g = rand(2, MAXCELLS // 2, 0.9999)
    emit(g)
elif i == 12:  # max cells, all good soil, square-ish
    emit(["1" * 700] * 714)
elif i == 13:  # max cells, dense random, square-ish
    emit(rand(700, 714, 0.97))
elif i == 14:  # max cells, tall and narrow
    emit(rand(MAXCELLS // 5, 5, 0.95))
else:  # max cells, a staircase of good soil: many different best candidates
    r, c = 500, 1000
    emit(["1" * min(c, (y + 1) * 2) + "0" * (c - min(c, (y + 1) * 2)) for y in range(r)])
