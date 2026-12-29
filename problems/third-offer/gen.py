import random
import sys

i = int(sys.argv[1])
rng = random.Random(106_000 + i)
N, V = 200_000, 10**9


def emit(p):
    assert 1 <= len(p) <= N
    assert all(1 <= x <= V for x in p)
    print(len(p))
    print(*p)


def rand(n, lo, hi):
    return [rng.randint(lo, hi) for _ in range(n)]


if i == 1:
    emit([30, 60, 90, 50, 80, 20, 10])
elif i == 2:
    emit([5, 5, 5, 5])
elif i == 3:
    emit([V])
elif i == 4:
    emit([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
elif i <= 8:
    emit(rand(rng.randint(5, 14), 1, 20))
elif i == 9:
    emit(rand(2_000, 1, 500))
elif i == 10:
    emit(rand(N, 1, V))
elif i == 11:
    emit([V - 4_000 * x for x in range(N)])  # each offer is the cheapest so far
elif i == 12:
    emit([1 + 4_000 * x for x in range(N)])  # each offer is the dearest so far
elif i == 13:
    emit(rand(N, 1, 10))
else:
    # cheap and dear offers in blocks, so the border keeps moving
    emit([rng.randint(1, V // 2) + (V // 2) * (x // 1_000 % 2) for x in range(N)])
