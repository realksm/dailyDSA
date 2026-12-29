import random
import sys

i = int(sys.argv[1])
rng = random.Random(105_000 + i)
N, V = 200_000, 10**9


def emit(s, t):
    assert 1 <= len(s) == len(t) <= N
    assert all(0 <= x <= V for x in s) and all(1 <= x <= V for x in t)
    print(len(s))
    print(*s)
    print(*t)


def rand(n, lo, hi):
    return [rng.randint(lo, hi) for _ in range(n)]


if i == 1:
    emit([1, 2, 5, 4], [3, 4, 2, 1])
elif i == 2:
    emit([10, 10, 10], [1, 5, 3])
elif i == 3:
    emit([0], [V])
elif i == 4:
    emit([8, 4, 0, 6, 2], [2, 2, 2, 2, 2])  # each one leaves when the last is back
elif i <= 8:
    n = rng.randint(4, 10)
    emit(rand(n, 0, 20), rand(n, 1, 9))
elif i == 9:
    emit(rand(2_000, 0, 10_000), rand(2_000, 1, 400))
elif i == 10:
    emit(rand(N, 0, V), rand(N, 1, V))
elif i == 11:
    emit([V] * N, [V] * N)  # everybody at once
elif i == 12:
    s = [5_000 * x for x in range(N)]
    rng.shuffle(s)
    emit(s, [5_000] * N)  # one boat does it all
elif i == 13:
    emit(rand(N, 0, V), rand(N, 1, 20_000))
else:
    emit([N - x for x in range(N)], rand(N, 1, N))
