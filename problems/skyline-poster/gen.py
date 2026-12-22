# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(84_000 + i)
MAXN = 200_000
LIM = 10**9


def emit(h):
    assert 1 <= len(h) <= MAXN
    assert all(1 <= x <= LIM for x in h)
    sys.stdout.write(f"{len(h)}\n{' '.join(map(str, h))}\n")


def rand(n, hi):
    return [rnd.randint(1, hi) for _ in range(n)]


if i == 1:  # sample
    emit([6, 2, 5, 4, 5, 1, 6])
elif i == 2:  # sample: the lowest building spans the whole street
    emit([4, 2, 3, 5])
elif i == 3:  # one building
    emit([LIM])
elif i == 4:  # all equal: the whole street
    emit([3] * 8)
elif i == 5:  # one tall tower wins
    emit([1, 1, 100, 1, 1])
elif i <= 8:  # small random
    emit(rand(rnd.randint(5, 50), 10))
elif i == 9:  # medium
    emit(rand(5_000, LIM))
elif i == 10:  # max, all equal max height: area 2e14
    emit([LIM] * MAXN)
elif i == 11:  # max, rising heights (naive killer: wide spans everywhere)
    emit(sorted(rand(MAXN, LIM)))
elif i == 12:  # max, falling heights
    emit(sorted(rand(MAXN, LIM), reverse=True))
elif i == 13:  # max, a valley: high at both ends, low in the middle
    h = sorted(rand(MAXN, LIM))
    emit(h[1::2][::-1] + h[0::2])
else:  # max, small heights: many ties
    emit(rand(MAXN, 20))
