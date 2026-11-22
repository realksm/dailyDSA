# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(79_000 + i)
MAXN = 200_000
LIM = 10**9


def emit(w):
    assert 1 <= len(w) <= MAXN
    assert all(1 <= x <= LIM for x in w)
    rnd.shuffle(w)
    sys.stdout.write(f"{len(w)}\n{' '.join(map(str, w))}\n")


if i == 1:  # sample
    emit([5, 6, 6, 7, 1])
elif i == 2:  # sample: one long run of weights, take every other one
    emit([1, 2, 3, 4, 5, 6])
elif i == 3:  # one gem
    emit([LIM])
elif i == 4:  # no two weights differ by 1: take everything
    emit([2, 4, 4, 10, 7, 2])
elif i == 5:  # many light gems beat one heavier neighbour
    emit([1] * 10 + [2])
elif i <= 8:  # small random, dense weights
    emit([rnd.randint(1, 15) for _ in range(rnd.randint(5, 40))])
elif i == 9:  # medium
    emit([rnd.randint(1, 3000) for _ in range(5_000)])
elif i == 10:  # max, all distinct consecutive weights (naive killer: 2e5 distinct values)
    s = rnd.randint(1, LIM - MAXN)
    emit(list(range(s, s + MAXN)))
elif i == 11:  # max, distinct weights in short runs separated by gaps
    w, x = [], rnd.randint(1, 1000)
    while len(w) < MAXN:
        run = rnd.randint(1, 6)
        w += list(range(x, x + run))[: MAXN - len(w)]
        x += run + rnd.randint(1, 3)
    emit(w)
elif i == 12:  # max, all the same heavy weight: answer needs 64 bits
    emit([LIM] * MAXN)
elif i == 13:  # max, dense small weights with many repeats
    emit([rnd.randint(1, 1000) for _ in range(MAXN)])
else:  # max random
    emit([rnd.randint(1, LIM) for _ in range(MAXN)])
