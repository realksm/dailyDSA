import random
import sys

i = int(sys.argv[1])
rng = random.Random(97_000 + i)
N, V = 200_000, 10**9


def emit(p):
    assert 1 <= len(p) <= N
    assert all(1 <= x <= V for x in p)
    print(len(p))
    print(*p)


def rand(n, lo, hi):
    return [rng.randint(lo, hi) for _ in range(n)]


if i == 1:
    emit([4, 9, 8, 3, 7, 6])
elif i == 2:
    emit([5, 5, 5])
elif i == 3:
    emit([7])
elif i == 4:
    emit([2, 3])
elif i <= 8:
    emit(rand(rng.randint(4, 12), 1, 12))
elif i == 9:
    emit(rand(2_000, 1, 1_000))
elif i == 10:
    emit([V] * N)
elif i == 11:
    emit(rand(N, 1, V))
elif i == 12:
    emit([V if x % 4 else 1 for x in range(N)])  # three good nights, then a bad one
elif i == 13:
    emit(rand(N, V - 100, V))
else:
    emit([x * 5_000 + 1 for x in range(N)])  # the pay only goes up
