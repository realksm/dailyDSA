# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(67_000 + i)
MAXN = 200_000
LIM = 10**9


def emit(a, b):
    for x in (a, b):
        assert 1 <= len(x) <= MAXN
        assert all(1 <= v <= LIM for v in x)
        assert all(x[j] < x[j + 1] for j in range(len(x) - 1))
    sys.stdout.write(f"{len(a)} {len(b)}\n{' '.join(map(str, a))}\n{' '.join(map(str, b))}\n")


def pick(k, lo, hi):
    return sorted(rnd.sample(range(lo, hi + 1), k))


if i == 1:  # sample
    emit([2, 5, 8, 11, 14], [1, 5, 6, 11, 20, 21])
elif i == 2:  # sample: nobody in common
    emit([3, 4, 9], [1, 7])
elif i == 3:  # one guest each, the same one
    emit([LIM], [LIM])
elif i == 4:  # identical lists
    a = pick(50, 1, 100)
    emit(a, a[:])
elif i == 5:  # one list inside the other
    a = pick(80, 1, 200)
    emit(a, sorted(rnd.sample(a, 20)))
elif i <= 8:  # small random, dense values so many match
    emit(pick(rnd.randint(1, 40), 1, 60), pick(rnd.randint(1, 40), 1, 60))
elif i == 9:  # medium
    emit(pick(5_000, 1, 20_000), pick(7_000, 1, 20_000))
elif i == 10:  # max, all of the second list below all of the first: none in common
    emit(pick(MAXN, LIM // 2 + 1, LIM), pick(MAXN, 1, LIM // 2))
elif i == 11:  # max, dense values: many in common
    emit(pick(MAXN, 1, 300_000), pick(MAXN, 1, 300_000))
elif i == 12:  # max, identical lists
    a = pick(MAXN, 1, LIM)
    emit(a, a[:])
elif i == 13:  # max vs tiny, second list mostly below with a few matches at the top
    a = pick(MAXN, LIM // 2 + 1, LIM)
    emit(a, pick(MAXN - 5, 1, LIM // 2) + a[-5:])
else:  # max random over the full range: few matches
    emit(pick(MAXN, 1, LIM), pick(MAXN, 1, LIM))
