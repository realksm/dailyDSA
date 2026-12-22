# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(65_000 + i)
MAXN = 200_000
LIM = 10**9


def emit(a):
    assert 1 <= len(a) <= MAXN
    assert all(-LIM <= x <= LIM for x in a)
    assert all(a[j] <= a[j + 1] for j in range(len(a) - 1))
    sys.stdout.write(f"{len(a)}\n{' '.join(map(str, a))}\n")


def rand_sorted(n, lo, hi):
    return sorted(rnd.randint(lo, hi) for _ in range(n))


if i == 1:  # sample
    emit([-7, -3, -1, 2, 5, 8])
elif i == 2:  # sample: every offset below the reference
    emit([-6, -4, -4, -1])
elif i == 3:  # one thermometer
    emit([-LIM])
elif i == 4:  # all exact
    emit([0] * 7)
elif i == 5:  # all above
    emit(rand_sorted(30, 0, 50))
elif i <= 8:  # small random with repeats
    n = rnd.randint(5, 60)
    emit(rand_sorted(n, -20, 20))
elif i == 9:  # medium
    emit(rand_sorted(5_000, -LIM, LIM))
elif i == 10:  # max, all below the reference (squares come out reversed)
    emit(rand_sorted(MAXN, -LIM, -1))
elif i == 11:  # max, mirrored pairs -x / x
    half = rand_sorted(MAXN // 2, 1, LIM)
    emit(sorted([-x for x in half] + half))
elif i == 12:  # max, extremes only: squares need 64 bits
    k = rnd.randint(1, MAXN - 1)
    emit([-LIM] * k + [LIM] * (MAXN - k))
elif i == 13:  # max, mostly negative with a short positive tail
    emit(rand_sorted(MAXN - 1000, -LIM, 0) + rand_sorted(1000, 0, LIM))
else:  # max random
    emit(rand_sorted(MAXN, -LIM, LIM))
