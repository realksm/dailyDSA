# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(70_000 + i)
MAXN = 200_000
LIM = 10**9


def emit(a):
    assert 1 <= len(a) <= MAXN
    assert all(-LIM <= x <= LIM for x in a)
    sys.stdout.write(f"{len(a)}\n{' '.join(map(str, a))}\n")


def rand(n, hi):
    return [rnd.randint(-hi, hi) for _ in range(n)]


def balanced(n, p, hi):
    # days 1..p-1 random, then day p, then a shuffle of the left side plus zero-sum pairs:
    # day p is a balance day (an earlier one may exist by chance); needs p - 1 <= n - p
    assert p - 1 <= n - p
    left = rand(p - 1, hi)
    right = left[:]
    while len(right) + 2 <= n - p:
        x = rnd.randint(-hi, hi)
        right += [x, -x]
    if len(right) < n - p:
        right.append(0)
    rnd.shuffle(right)
    return left + [rnd.randint(-hi, hi)] + right


if i == 1:  # sample
    emit([3, -1, 5, 4, -2])
elif i == 2:  # sample: no balance day
    emit([1, 2, 3])
elif i == 3:  # one day: both sides are empty
    emit([-LIM])
elif i == 4:  # the last day balances (everything before sums to 0)
    emit([4, -4, 2, -2, 9])
elif i == 5:  # all zero: day 1 already balances
    emit([0] * 10)
elif i <= 8:  # small random, small values so balance days happen
    emit(rand(rnd.randint(2, 40), 3))
elif i == 9:  # medium, constructed balance day
    emit(balanced(5_000, 2_001, LIM)[::-1])  # balance day 3000
elif i == 10:  # max random, almost surely none (naive killer)
    emit(rand(MAXN, LIM))
elif i == 11:  # max, all positive: none
    emit([rnd.randint(1, LIM) for _ in range(MAXN)])
elif i == 12:  # max, constructed balance day near the end
    emit(balanced(MAXN, 301, LIM)[::-1])  # balance day n - 300
elif i == 13:  # max, constructed balance day in the middle
    emit(balanced(MAXN, MAXN // 2, LIM))
else:  # max, extremes: totals far beyond 2^31; days 99999 and 100000 balance, the answer is 99999
    emit([LIM] * 99_999 + [-LIM] + [LIM] * 99_999 + [0])

