import random
import sys

i = int(sys.argv[1])
rng = random.Random(99_000 + i)
N, V = 200_000, 10**9


def emit(h):
    assert 1 <= len(h) <= N
    assert all(1 <= x <= V for x in h)
    print(len(h))
    print(*h)


def rand(n, lo, hi):
    return [rng.randint(lo, hi) for _ in range(n)]


if i == 1:
    emit([150, 180, 160, 160, 175, 155, 170])
elif i == 2:
    emit([9, 7, 5, 5])
elif i == 3:
    emit([1])
elif i == 4:
    emit([V] * 6)
elif i <= 8:
    emit(rand(rng.randint(5, 12), 1, 9))
elif i == 9:
    emit(rand(2_000, 1, 300))
elif i == 10:
    emit(rand(N, 1, V))
elif i == 11:
    emit([V - 4_000 * x for x in range(N)])  # only goes down: one person is left
elif i == 12:
    emit([1 + 4_900 * x + rng.randint(0, 100_000) for x in range(N)])  # rises, with noise
elif i == 13:
    emit(rand(N, 1, 50))  # many equal heights
else:
    # runs that go up, each starting lower than the one before
    emit([1_000 * (400 - x // 500) + x % 500 * rng.randint(1, 3) for x in range(N)])
