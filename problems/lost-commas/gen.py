import random
import sys

i = int(sys.argv[1])
rng = random.Random(98_000 + i)
N, V = 200_000, 10**9


def emit(k, s):
    assert 1 <= len(s) <= N and 1 <= k <= V
    assert set(s) <= set("0123456789")
    print(len(s), k)
    print(s)


def digits(n, pool):
    return "".join(rng.choices(pool, k=n))


def joined(n, k):
    """Real ticket numbers glued together, so at least one reading exists."""
    parts, size = [], 0
    while True:
        t = str(rng.randint(1, k))
        if size + len(t) > n:
            break
        parts.append(t)
        size += len(t)
    return "".join(parts)


if i == 1:
    emit(20, "31415")
elif i == 2:
    emit(100, "500")
elif i == 3:
    emit(9, "0")
elif i == 4:
    emit(1, "1111")
elif i == 5:
    emit(V, "1000000000")
elif i <= 9:
    emit(rng.choice([5, 12, 26, 130]), digits(rng.randint(4, 12), "0112234"))
elif i == 10:
    emit(365, joined(2_000, 365))
elif i == 11:
    emit(V, "1" * N)
elif i == 12:
    emit(V, joined(N, V))
elif i == 13:
    emit(26, digits(N, "12"))
elif i == 14:
    emit(987_654_321, digits(N, "123456789"))
else:
    emit(V, digits(N // 2, "123456789") + "0" * 10 + digits(N // 2 - 10, "123456789"))
