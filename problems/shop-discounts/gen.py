# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(82_000 + i)
MAXN = 200_000
LIM = 10**9


def emit(p):
    assert 1 <= len(p) <= MAXN
    assert all(1 <= x <= LIM for x in p)
    sys.stdout.write(f"{len(p)}\n{' '.join(map(str, p))}\n")


def rand(n, hi):
    return [rnd.randint(1, hi) for _ in range(n)]


if i == 1:  # sample
    emit([5, 9, 3, 3, 7, 1])
elif i == 2:  # sample: rising prices, no discounts at all
    emit([1, 2, 3, 4, 5])
elif i == 3:  # one item
    emit([LIM])
elif i == 4:  # all equal: every item but the last is free
    emit([7] * 6)
elif i == 5:  # falling prices: each item gets the next one off
    emit([50, 40, 30, 20, 10])
elif i <= 8:  # small random with repeats
    emit(rand(rnd.randint(5, 50), 10))
elif i == 9:  # medium
    emit(rand(5_000, LIM))
elif i == 10:  # max, rising prices: nothing is discounted, total beyond 2^31 (naive killer)
    emit(sorted(rand(MAXN, LIM)))
elif i == 11:  # max, all max price: every item but the last is free
    emit([LIM] * MAXN)
elif i == 12:  # max, rising with one cheap item at the very end
    emit(sorted(rand(MAXN - 1, LIM)) + [1])
elif i == 13:  # max, saw-tooth runs
    emit([1 + (j % 500) * 2_000_000 + rnd.randint(0, 1_000_000) for j in range(MAXN)])
else:  # max random
    emit(rand(MAXN, LIM))
