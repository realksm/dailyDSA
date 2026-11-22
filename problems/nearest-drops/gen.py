# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(81_000 + i)
MAXN = 200_000
LIM = 10**9


def emit(k, pts):
    assert 1 <= k <= len(pts) <= MAXN
    assert all(-LIM <= x <= LIM and -LIM <= y <= LIM for x, y in pts)
    sys.stdout.write(f"{len(pts)} {k}\n" + "\n".join(f"{x} {y}" for x, y in pts) + "\n")


def rand(n, hi):
    return [(rnd.randint(-hi, hi), rnd.randint(-hi, hi)) for _ in range(n)]


if i == 1:  # sample
    emit(2, [(2, 2), (-3, 0), (1, -1), (0, 3)])
elif i == 2:  # sample: all on one ring, ties broken by number
    emit(2, [(0, 5), (5, 0), (-3, 4), (4, -3), (0, -5)])
elif i == 3:  # one parcel
    emit(1, [(-LIM, LIM)])
elif i == 4:  # k = n: everything, sorted
    emit(8, rand(8, 6))
elif i == 5:  # parcels at the depot itself
    emit(3, [(0, 0), (1, 0), (0, 0), (0, 1), (0, 0)])
elif i <= 8:  # small random, small coordinates: many ties
    n = rnd.randint(5, 50)
    emit(rnd.randint(1, n), rand(n, 4))
elif i == 9:  # medium
    emit(1000, rand(5_000, LIM))
elif i == 10:  # max, k = n/2 (naive killer)
    emit(MAXN // 2, rand(MAXN, LIM))
elif i == 11:  # max, k = 1
    emit(1, rand(MAXN, LIM))
elif i == 12:  # max, k = n, extreme corners: distances near 2e18
    emit(MAXN, [(rnd.choice([-LIM, LIM]), rnd.choice([-LIM, LIM - rnd.randint(0, 3)])) for _ in range(MAXN)])
elif i == 13:  # max, tiny coordinates: huge ties
    emit(70_000, rand(MAXN, 20))
else:  # max, random k
    emit(rnd.randint(1, MAXN), rand(MAXN, LIM))
