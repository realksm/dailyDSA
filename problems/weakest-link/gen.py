# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(88_000 + i)
MAXN = 200_000
LIM = 10**6


def emit(v):
    assert 1 <= len(v) <= MAXN
    assert all(1 <= x <= LIM for x in v)
    sys.stdout.write(f"{len(v)}\n{' '.join(map(str, v))}\n")


def rand(n, hi):
    return [rnd.randint(1, hi) for _ in range(n)]


if i == 1:  # sample
    emit([2, 6, 5, 1])
elif i == 2:  # sample: all equal, the whole row is best
    emit([3, 3, 3])
elif i == 3:  # one singer
    emit([LIM])
elif i == 4:  # one loud singer beats every wider section
    emit([1, 1, 50, 1, 1])
elif i == 5:  # rising: some suffix wins
    emit(list(range(1, 21)))
elif i <= 8:  # small random
    emit(rand(rnd.randint(5, 50), 20))
elif i == 9:  # medium
    emit(rand(5_000, LIM))
elif i == 10:  # max, all loudest: 1e6 * 2e11 = 2e17
    emit([LIM] * MAXN)
elif i == 11:  # max, rising (naive killer)
    emit(sorted(rand(MAXN, LIM)))
elif i == 12:  # max, falling
    emit(sorted(rand(MAXN, LIM), reverse=True))
elif i == 13:  # max, few distinct strengths: ties everywhere
    emit(rand(MAXN, 4))
else:  # max random
    emit(rand(MAXN, LIM))
