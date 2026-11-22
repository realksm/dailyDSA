# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(86_000 + i)
MAXN = 200_000


def emit(k, s):
    assert 1 <= k <= len(s) <= MAXN
    assert s.isdigit()
    sys.stdout.write(f"{len(s)} {k}\n{s}\n")


def rand(n, alpha="0123456789"):
    return "".join(rnd.choice(alpha) for _ in range(n))


if i == 1:  # sample
    emit(2, "7019284")
elif i == 2:  # sample: leading zeros after the deletion
    emit(1, "40030")
elif i == 3:  # delete everything
    emit(4, "9134")
elif i == 4:  # one digit
    emit(1, "7")
elif i == 5:  # rising digits: delete from the end
    emit(3, "123456789")
elif i == 6:  # only zeros remain
    emit(2, "900900")
elif i <= 9:  # small random
    n = rnd.randint(5, 40)
    emit(rnd.randint(1, n), rand(n))
elif i == 10:  # medium
    emit(1_700, rand(5_000))
elif i == 11:  # max, digits 1-9, k = n/2 (naive killer: windows of 1e5 digits)
    emit(MAXN // 2, rand(MAXN, "123456789"))
elif i == 12:  # max, falling digits repeated: lots of popping
    emit(MAXN // 3, ("9876543210" * (MAXN // 10)))
elif i == 13:  # max, all the same digit
    emit(12_345, "5" * MAXN)
elif i == 14:  # max, a 1 followed by zeros and noise: big leading-zero strip
    emit(1, "1" + "0" * 150_000 + rand(MAXN - 150_001))
else:  # max random, random k
    emit(rnd.randint(1, MAXN), rand(MAXN))
