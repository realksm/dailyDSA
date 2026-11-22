# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(83_000 + i)
MAXN = 200_000
LIM = 10**9


def emit(h):
    assert 1 <= len(h) <= MAXN
    assert all(1 <= x <= LIM for x in h)
    sys.stdout.write(f"{len(h)}\n{' '.join(map(str, h))}\n")


def rand(n, hi):
    return [rnd.randint(1, hi) for _ in range(n)]


if i == 1:  # sample
    emit([2, 7, 1, 7, 4])
elif i == 2:  # sample: two tallest beacons of equal height, both -1
    emit([5, 2, 5, 3, 1])
elif i == 3:  # one beacon
    emit([LIM])
elif i == 4:  # all equal: nobody is taller
    emit([6] * 7)
elif i == 5:  # falling heights: everyone wraps around to beacon 1
    emit([9, 8, 7, 6, 5, 4])
elif i <= 8:  # small random with repeats
    emit(rand(rnd.randint(5, 50), 6))
elif i == 9:  # medium
    emit(rand(5_000, LIM))
elif i == 10:  # max, all equal (naive killer: every walk goes all the way round)
    emit([LIM] * MAXN)
elif i == 11:  # max, falling heights: answers wrap around, up to n - 1 steps
    emit(sorted(rand(MAXN, LIM), reverse=True))
elif i == 12:  # max, rising heights: 1 step each, the last is -1
    emit(sorted(rand(MAXN, LIM)))
elif i == 13:  # max, two heights only
    emit([rnd.choice([1, 2]) for _ in range(MAXN)])
else:  # max random
    emit(rand(MAXN, LIM))
