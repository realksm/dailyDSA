import random
import sys

i = int(sys.argv[1])
rng = random.Random(108_000 + i)
N, V = 200_000, 10**9


def emit(k, a, b):
    assert 1 <= len(a) <= N and 1 <= len(b) <= N
    assert 1 <= k <= min(N, len(a) * len(b))
    assert all(1 <= x <= V for x in a + b)
    print(len(a), len(b), k)
    print(*a)
    print(*b)


def rand(n, lo, hi):
    return [rng.randint(lo, hi) for _ in range(n)]


if i == 1:
    emit(4, [3, 1, 4], [2, 5])
elif i == 2:
    emit(4, [1, 1], [20, 10])
elif i == 3:
    emit(1, [V], [V])
elif i == 4:
    emit(5, [7], [5, 3, 9, 1, 4])
elif i <= 8:
    n, m = rng.randint(2, 6), rng.randint(2, 6)
    emit(rng.randint(1, n * m), rand(n, 1, 15), rand(m, 1, 15))
elif i == 9:
    emit(5_000, rand(300, 1, 1_000), rand(200, 1, 1_000))
elif i == 10:
    emit(N, rand(N, 1, V), rand(N, 1, V))
elif i == 11:
    emit(N, [V] * N, [V] * N)  # 64-bit answer, everything is a tie
elif i == 12:
    emit(N, rand(N, 1, 1_000), [V] + rand(N - 1, 1, V))
elif i == 13:
    emit(N, rand(N, V - 1_000, V), rand(3, 1, V))
else:
    emit(N, [V - 7 * x for x in range(N)], [1 + 7 * x for x in range(N)])
