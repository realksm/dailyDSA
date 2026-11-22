# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(73_000 + i)
MAXN = 200_000
LIM = 10**9


def emit(m, k, d):
    n = len(d)
    assert 1 <= n <= MAXN
    assert 1 <= m <= n and 1 <= k <= n
    assert all(1 <= x <= LIM for x in d)
    sys.stdout.write(f"{n} {m} {k}\n{' '.join(map(str, d))}\n")


def rand(n, hi):
    return [rnd.randint(1, hi) for _ in range(n)]


if i == 1:  # sample
    emit(2, 2, [1, 4, 2, 2, 3, 1])
elif i == 2:  # sample: not enough lanterns for m spots of k
    emit(3, 2, [5, 1, 3, 2, 4])
elif i == 3:  # one lantern, one spot
    emit(1, 1, [LIM])
elif i == 4:  # k = 1: the m-th smallest day
    emit(4, 1, [9, 2, 7, 7, 1, 5])
elif i == 5:  # every lantern is needed: the last day
    emit(3, 4, rand(12, 50))
elif i <= 8:  # small random
    n = rnd.randint(5, 40)
    k = rnd.randint(1, 4)
    emit(rnd.randint(1, max(1, n // k)), k, rand(n, 30))
elif i == 9:  # medium
    emit(100, 20, rand(5_000, LIM))
elif i == 10:  # max, distinct days, all lanterns needed (naive killer)
    d = rnd.sample(range(1, LIM + 1), MAXN)
    emit(MAXN // 4, 4, d)
elif i == 11:  # max, m * k > n: never
    emit(MAXN, MAXN, rand(MAXN, LIM))
elif i == 12:  # max, one long spot
    emit(1, MAXN // 2, rand(MAXN, LIM))
elif i == 13:  # max, many small spots, few distinct days
    emit(60_000, 3, rand(MAXN, 1000))
else:  # max, distinct days rising towards the middle, many spots
    d = sorted(rnd.sample(range(1, LIM + 1), MAXN))
    d = d[0::2] + d[1::2][::-1]
    emit(40_000, 4, d)
