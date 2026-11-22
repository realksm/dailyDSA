# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(74_000 + i)
MAXN = 200_000
LIM = 10**9


def emit(p):
    assert 1 <= len(p) <= MAXN
    assert all(1 <= x <= LIM for x in p)
    sys.stdout.write(f"{len(p)}\n{' '.join(map(str, p))}\n")


def rand(n, hi):
    return [rnd.randint(1, hi) for _ in range(n)]


if i == 1:  # sample
    emit([6, 8, 8, 3, 5, 9, 1])
elif i == 2:  # sample: falling prices, every span is 1
    emit([50, 40, 30, 20])
elif i == 3:  # one day
    emit([LIM])
elif i == 4:  # all the same price
    emit([5] * 9)
elif i <= 7:  # small random, many repeats
    emit(rand(rnd.randint(5, 50), 8))
elif i == 8:  # medium
    emit(rand(5_000, LIM))
elif i == 9:  # max, rising prices: span = day number (naive killer)
    emit(sorted(rand(MAXN, LIM)))
elif i == 10:  # max, all equal
    emit([LIM] * MAXN)
elif i == 11:  # max, falling prices
    emit(sorted(rand(MAXN, LIM), reverse=True))
elif i == 12:  # max, saw-tooth: rising runs of 1000 that drop back
    emit([1 + (j % 1000) * 1000 + rnd.randint(0, 999) for j in range(MAXN)])
elif i == 13:  # max, rising with small dips
    base = sorted(rand(MAXN, LIM))
    emit([max(1, x - rnd.randint(0, 5000)) for x in base])
else:  # max random
    emit(rand(MAXN, LIM))
