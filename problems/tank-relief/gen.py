import random
import sys

i = int(sys.argv[1])
rng = random.Random(103_000 + i)
N, V = 200_000, 10**9


def emit(m, a):
    assert 1 <= len(a) <= N and 1 <= m <= N
    assert all(1 <= x <= V for x in a)
    print(len(a), m)
    print(*a)


def rand(n, lo, hi):
    return [rng.randint(lo, hi) for _ in range(n)]


if i == 1:
    emit(3, [9, 5, 14, 2])
elif i == 2:
    emit(5, [1, 3])
elif i == 3:
    emit(1, [1])
elif i == 4:
    emit(3, [7, 7, 7, 7])
elif i <= 8:
    emit(rng.randint(1, 15), rand(rng.randint(2, 8), 1, 40))
elif i == 9:
    emit(3_000, rand(1_000, 1, 1_000))
elif i == 10:
    emit(1, [V] * N)  # 64-bit answer
elif i == 11:
    emit(N, rand(N, 1, V))
elif i == 12:
    emit(N, [V] * N)
elif i == 13:
    emit(N, rand(N, 1, 3))  # many tanks run dry
else:
    emit(N, [V - 4_000 * x for x in range(N)])
