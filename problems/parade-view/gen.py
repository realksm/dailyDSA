# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(75_000 + i)
MAXN = 200_000
LIM = 10**9


def emit(h):
    assert 1 <= len(h) <= MAXN
    assert all(1 <= x <= LIM for x in h)
    assert len(set(h)) == len(h)
    sys.stdout.write(f"{len(h)}\n{' '.join(map(str, h))}\n")


def distinct(n, hi=LIM):
    return rnd.sample(range(1, hi + 1), n)


if i == 1:  # sample
    emit([4, 6, 1, 3, 2, 5])
elif i == 2:  # sample: rising heights, everyone sees only the next one
    emit([150, 160, 170, 180])
elif i == 3:  # one spectator
    emit([LIM])
elif i == 4:  # falling heights: each sees only the next one too
    emit([9, 7, 5, 3, 1])
elif i <= 7:  # small random
    emit(distinct(rnd.randint(5, 50), 100))
elif i == 8:  # medium
    emit(distinct(5_000))
elif i == 9:  # max, falling heights (naive killer: no one taller ever stops the scan)
    emit(sorted(distinct(MAXN), reverse=True))
elif i == 10:  # max, rising heights
    emit(sorted(distinct(MAXN)))
elif i == 11:  # max, a valley: falling then rising, the tall ends see many
    h = sorted(distinct(MAXN))
    emit(h[0::2][::-1] + h[1::2])
elif i == 12:  # max, a mountain: rising then falling
    h = sorted(distinct(MAXN))
    emit(h[0::2] + h[1::2][::-1])
elif i == 13:  # max, one giant at the front, the rest random
    h = distinct(MAXN, LIM - 1)
    h[0] = LIM
    emit(h)
else:  # max random
    emit(distinct(MAXN))
