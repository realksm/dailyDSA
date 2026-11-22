# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(80_000 + i)
MAXN = 200_000
LIM = 10**9


def emit(a):
    assert 1 <= len(a) <= MAXN
    assert all(1 <= x <= LIM for x in a)
    sys.stdout.write(f"{len(a)}\n{' '.join(map(str, a))}\n")


def rand(n, hi):
    return [rnd.randint(1, hi) for _ in range(n)]


if i == 1:  # sample
    emit([5, 2, 8, 4])
elif i == 2:  # sample: joining the two smallest first matters
    emit([1, 2, 3, 4, 5])
elif i == 3:  # one reel: nothing to join
    emit([LIM])
elif i == 4:  # two reels
    emit([7, 9])
elif i == 5:  # all equal
    emit([10] * 16)
elif i <= 8:  # small random
    emit(rand(rnd.randint(3, 40), 100))
elif i == 9:  # medium
    emit(rand(5_000, LIM))
elif i == 10:  # max random (naive killer)
    emit(rand(MAXN, LIM))
elif i == 11:  # max, all the longest reel: answer far beyond 2^31
    emit([LIM] * MAXN)
elif i == 12:  # max, all short reels
    emit([1] * MAXN)
elif i == 13:  # max, given longest first: the shortest reels sit at the end
    emit(sorted(rand(MAXN, LIM))[::-1])
else:  # max, a few huge reels among tiny ones
    a = rand(MAXN, 10)
    for _ in range(100):
        a[rnd.randrange(MAXN)] = LIM
    emit(a)
