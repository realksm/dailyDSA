# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(85_000 + i)
MAXN = 200_000
LIM = 10**9


def emit(r):
    assert 1 <= len(r) <= MAXN
    assert all(1 <= x <= LIM for x in r)
    sys.stdout.write(f"{len(r)}\n{' '.join(map(str, r))}\n")


def rand(n, hi):
    return [rnd.randint(1, hi) for _ in range(n)]


if i == 1:  # sample
    emit([4, 2, 5, 2])
elif i == 2:  # sample: equal ratings, every stretch counted once
    emit([2, 2, 2, 2])
elif i == 3:  # one segment, the largest rating
    emit([LIM])
elif i == 4:  # rising
    emit([1, 2, 3, 4, 5, 6])
elif i == 5:  # small ratings with many ties
    emit(rand(30, 3))
elif i <= 8:  # small random
    emit(rand(rnd.randint(5, 50), 100))
elif i == 9:  # medium
    emit(rand(5_000, LIM))
elif i == 10:  # max, all equal max rating: the modulo matters a lot
    emit([LIM] * MAXN)
elif i == 11:  # max, rising
    emit(sorted(rand(MAXN, LIM)))
elif i == 12:  # max, falling
    emit(sorted(rand(MAXN, LIM), reverse=True))
elif i == 13:  # max, few distinct values: ties everywhere
    emit(rand(MAXN, 5))
else:  # max random
    emit(rand(MAXN, LIM))
