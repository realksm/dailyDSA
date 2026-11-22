# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(68_000 + i)
MAXN = 200_000
LIM = 10**9


def emit(t, a):
    assert 1 <= len(a) <= MAXN
    assert all(1 <= x <= LIM for x in a)
    assert 1 <= t <= 10**15
    sys.stdout.write(f"{len(a)} {t}\n{' '.join(map(str, a))}\n")


def rand(n, hi):
    return [rnd.randint(1, hi) for _ in range(n)]


if i == 1:  # sample
    emit(10, [3, 4, 1, 1, 6, 2])
elif i == 2:  # sample: all days together fall short
    emit(20, [4, 5, 3, 6])
elif i == 3:  # one day, enough
    emit(LIM, [LIM])
elif i == 4:  # one day, not enough
    emit(2, [1])
elif i == 5:  # a single day already reaches the target
    a = rand(30, 50)
    a[17] = 500
    emit(400, a)
elif i == 6:  # exactly the whole walk
    a = rand(40, 100)
    emit(sum(a), a)
elif i <= 9:  # small random
    a = rand(rnd.randint(5, 60), 30)
    emit(rnd.randint(1, sum(a) + 10), a)
elif i == 10:  # medium
    a = rand(5_000, LIM)
    emit(rnd.randint(1, sum(a)), a)
elif i == 11:  # max, target one more than everything: answer 0 (naive killer)
    a = rand(MAXN, LIM)
    emit(sum(a) + 1, a)
elif i == 12:  # max, target needs about half the walk
    a = rand(MAXN, LIM)
    emit(sum(a) // 2, a)
elif i == 13:  # max, small days with a few huge ones: the answer is short
    a = rand(MAXN, 100)
    for _ in range(50):
        a[rnd.randrange(MAXN)] = LIM
    emit(3 * LIM, a)
else:  # max, all max values, target near 10^15: answer needs 64-bit totals
    emit(10**15, [LIM] * MAXN)
