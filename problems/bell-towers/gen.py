import random
import sys

i = int(sys.argv[1])
rng = random.Random(104_000 + i)
N, V = 200_000, 10**9


def emit(k, a, d):
    assert 1 <= len(a) == len(d) <= N and 1 <= k <= N
    assert all(1 <= x <= V for x in a + d)
    print(len(a), k)
    print(*a)
    print(*d)


def rand(n, lo, hi):
    return [rng.randint(lo, hi) for _ in range(n)]


if i == 1:
    emit(6, [2, 3, 1], [3, 2, 10])
elif i == 2:
    emit(3, [4, 4], [1, 5])
elif i == 3:
    emit(N, [V], [V])
elif i == 4:
    emit(7, [5, 5, 5], [5, 5, 5])
elif i <= 8:
    n = rng.randint(2, 6)
    emit(rng.randint(5, 25), rand(n, 1, 9), rand(n, 1, 6))
elif i == 9:
    emit(3_000, rand(700, 1, 500), rand(700, 1, 60))
elif i == 10:
    emit(N, rand(N, 1, 1_000), rand(N, 1, 100))
elif i == 11:
    emit(N - 1, [V] * N, [1] * N)  # everything is a tie
elif i == 12:
    emit(N, rand(N, 1, V), rand(N, 1, V))
elif i == 13:
    emit(N, [V - x for x in range(N)], rand(N, 1, 50))
else:
    emit(N, [1] * (N // 2) + rand(N // 2, V // 2, V), [V] * (N // 2) + rand(N // 2, 1, V))
