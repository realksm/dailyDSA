# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(72_000 + i)
MAXN = 200_000
LIM = 10**9


def emit(m, r):
    assert 1 <= len(r) <= MAXN
    assert all(1 <= x <= LIM for x in r)
    assert 1 <= m <= 10**15
    sys.stdout.write(f"{len(r)} {m}\n{' '.join(map(str, r))}\n")


def rand(n, hi):
    return [rnd.randint(1, hi) for _ in range(n)]


if i == 1:  # sample
    emit(5, [9, 14, 4])
elif i == 2:  # sample: not enough rope even for 1 cm pieces
    emit(15, [4, 3, 6])
elif i == 3:  # one coil, one piece: the whole coil
    emit(1, [LIM])
elif i == 4:  # one coil cut into 1 cm pieces exactly
    emit(37, [37])
elif i == 5:  # all coils equal, m a multiple
    emit(30, [12] * 10)
elif i <= 8:  # small random
    r = rand(rnd.randint(2, 30), 60)
    emit(rnd.randint(1, sum(r)), r)
elif i == 9:  # medium
    r = rand(5_000, LIM)
    emit(rnd.randint(1, 10**6), r)
elif i == 10:  # max, m = total length: L = 1 (naive killer)
    r = rand(MAXN, LIM)
    emit(sum(r), r)
elif i == 11:  # max, m = total + 1: answer 0
    r = rand(MAXN, LIM)
    emit(sum(r) + 1, r)
elif i == 12:  # max, m = 1: the longest coil
    emit(1, rand(MAXN, LIM))
elif i == 13:  # max, mid-size m
    emit(rnd.randint(10**9, 10**11), rand(MAXN, LIM))
else:  # max, all coils max length, huge m: piece counts beyond 2^31
    emit(10**14 + 7, [LIM] * MAXN)
