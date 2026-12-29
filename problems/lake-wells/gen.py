import random
import sys

i = int(sys.argv[1])
rng = random.Random(101_000 + i)
N, V = 200_000, 10**9


def emit(c):
    assert 3 <= len(c) <= N
    assert all(1 <= x <= V for x in c)
    print(len(c))
    print(*c)


def rand(n, lo, hi):
    return [rng.randint(lo, hi) for _ in range(n)]


if i == 1:
    emit([1, 2, 1, 9, 9, 9, 2])
elif i == 2:
    emit([10, 1, 10, 10])
elif i == 3:
    emit([5, 3, 4])
elif i == 4:
    emit([1, 9, 9, 1, 9])  # as a line this would need a well at the last house or the one before
elif i <= 8:
    emit(rand(rng.randint(5, 13), 1, 12))
elif i == 9:
    emit(rand(2_000, 1, 1_000))
elif i == 10:
    emit([V] * (N - 1))  # 199 999 = 3 * 66 666 + 1: one well more than a third
elif i == 11:
    emit(rand(N, 1, V))
elif i == 12:
    emit([1 if x % 3 == 2 else V for x in range(N)])  # the cheap houses don't close the circle
elif i == 13:
    emit(rand(N, V - 100, V))
else:
    emit([rng.choice([1, 2, V]) for _ in range(N)])
