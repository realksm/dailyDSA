# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(71_000 + i)
MAXN = 200_000
LIM = 10**9


def emit(k, a):
    assert 1 <= len(a) <= MAXN
    assert all(-LIM <= x <= LIM for x in a)
    assert -10**15 <= k <= 10**15
    sys.stdout.write(f"{len(a)} {k}\n{' '.join(map(str, a))}\n")


def rand(n, hi):
    return [rnd.randint(-hi, hi) for _ in range(n)]


if i == 1:  # sample
    emit(3, [1, 2, 0, 3, -3, 3])
elif i == 2:  # sample: no run works
    emit(10, [3, 1, 4, 1])
elif i == 3:  # one question, equal to k
    emit(-LIM, [-LIM])
elif i == 4:  # one question, not equal
    emit(0, [5])
elif i == 5:  # all zeros, k = 0: every run counts
    emit(0, [0] * 12)
elif i <= 8:  # small random, small values
    a = rand(rnd.randint(5, 50), 3)
    emit(rnd.randint(-4, 4), a)
elif i == 9:  # medium
    emit(rnd.randint(-10, 10), rand(5_000, 5))
elif i == 10:  # max, all zeros, k = 0: n(n+1)/2 runs, needs 64 bits
    emit(0, [0] * MAXN)
elif i == 11:  # max, small values, many matches
    emit(7, rand(MAXN, 3))
elif i == 12:  # max, alternating +x/-x, k = 0
    x = rnd.randint(1, LIM)
    emit(0, [x, -x] * (MAXN // 2))
elif i == 13:  # max, huge values, k = total of a long middle stretch
    a = rand(MAXN, LIM)
    emit(sum(a[1000:150_000]), a)
else:  # max, all positive, k = the total of everything: exactly one run
    a = [rnd.randint(1, LIM) for _ in range(MAXN)]
    emit(sum(a), a)
