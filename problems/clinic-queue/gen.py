import random
import sys

i = int(sys.argv[1])
rng = random.Random(107_000 + i)
N, V = 200_000, 10**9


def emit(k, a, u, d):
    assert 1 <= len(a) == len(u) == len(d) <= N and 1 <= k <= N
    assert a == sorted(a) and 0 <= a[0] and a[-1] <= V
    assert all(1 <= x <= V for x in u + d)
    print(len(a), k)
    print(*a)
    print(*u)
    print(*d)


def rand(n, lo, hi):
    return [rng.randint(lo, hi) for _ in range(n)]


if i == 1:
    emit(1, [0, 1, 2, 2, 20], [1, 3, 5, 5, 1], [4, 2, 3, 1, 5])
elif i == 2:
    emit(2, [3, 3, 3, 4], [2, 9, 4, 9], [5, 2, 1, 1])
elif i == 3:
    emit(N, [V], [1], [V])
elif i == 4:
    emit(3, [0, 0, 0, 0, 0, 0], [4, 4, 4, 4, 4, 4], [2, 2, 2, 2, 2, 2])
elif i <= 9:
    n = rng.randint(5, 11)
    emit(rng.randint(1, 3), sorted(rand(n, 0, 15)), rand(n, 1, 4), rand(n, 1, 7))
elif i == 10:
    emit(5, sorted(rand(2_000, 0, 20_000)), rand(2_000, 1, 50), rand(2_000, 1, 60))
elif i == 11:
    emit(1, sorted(rand(N, 0, 1_000)), rand(N, 1, V), [V] * N)  # 64-bit answers
elif i == 12:
    emit(N // 2, [0] * N, rand(N, 1, V), rand(N, 1, V))
elif i == 13:
    emit(40, sorted(rand(N, 0, V)), rand(N, 1, 10), rand(N, 1, 400_000))  # just too busy
elif i == 14:
    emit(3, [x // 2 for x in range(N)], list(range(1, N + 1)), rand(N, 1, 20))  # newest is most urgent
else:
    # quiet and busy hours: the waiting room empties and fills up again
    emit(2, sorted(V // 20 * rng.randint(0, 19) + rng.randint(0, 100) for _ in range(N)),
         rand(N, 1, 1_000), rand(N, 1, 5_000))
