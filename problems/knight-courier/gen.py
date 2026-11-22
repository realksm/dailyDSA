# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(77_000 + i)
MAXN = 500
MAXQ = 200_000


def emit(n, sr, sc, qs):
    assert 1 <= n <= MAXN and 1 <= len(qs) <= MAXQ
    assert 1 <= sr <= n and 1 <= sc <= n
    assert all(1 <= a <= n and 1 <= b <= n for a, b in qs)
    sys.stdout.write(f"{n} {sr} {sc} {len(qs)}\n" + "\n".join(f"{a} {b}" for a, b in qs) + "\n")


def rand_q(n, q):
    return [(rnd.randint(1, n), rnd.randint(1, n)) for _ in range(q)]


if i == 1:  # sample
    emit(5, 1, 1, [(2, 3), (5, 5), (1, 1), (1, 2)])
elif i == 2:  # sample: 3 x 3, the centre is unreachable
    emit(3, 1, 1, [(2, 2), (3, 3), (3, 2)])
elif i == 3:  # 1 x 1
    emit(1, 1, 1, [(1, 1)])
elif i == 4:  # 2 x 2: no ride at all
    emit(2, 1, 2, [(1, 1), (1, 2), (2, 1), (2, 2)])
elif i == 5:  # 4 x 4, every field
    emit(4, 2, 3, [(a, b) for a in range(1, 5) for b in range(1, 5)])
elif i <= 8:  # small random boards
    n = rnd.randint(3, 12)
    emit(n, rnd.randint(1, n), rnd.randint(1, n), rand_q(n, 40))
elif i == 9:  # medium
    emit(100, 37, 81, rand_q(100, 5_000))
elif i == 10:  # max, home in a corner, letters for the far corner area (naive killer)
    emit(MAXN, 1, 1, [(rnd.randint(MAXN - 3, MAXN), rnd.randint(MAXN - 3, MAXN)) for _ in range(MAXQ)])
elif i == 11:  # max, home in the centre, random letters
    emit(MAXN, 250, 251, rand_q(MAXN, MAXQ))
elif i == 12:  # max, home in a corner, random letters
    emit(MAXN, MAXN, 1, rand_q(MAXN, MAXQ))
elif i == 13:  # max, letters near home (corner tricks: a neighbouring square)
    emit(MAXN, 1, 1, [(rnd.randint(1, 3), rnd.randint(1, 3)) for _ in range(MAXQ)])
else:  # 3 x 3 board, many letters, some to the unreachable centre
    emit(3, 3, 1, rand_q(3, MAXQ))
