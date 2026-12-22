# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(66_000 + i)
MAXN = 200_000


def emit(s):
    assert 1 <= len(s) <= MAXN
    assert all("a" <= ch <= "z" for ch in s)
    sys.stdout.write(f"{len(s)}\n{s}\n")


def pal(n, alpha):
    half = [rnd.choice(alpha) for _ in range(n // 2)]
    mid = [rnd.choice(alpha)] if n % 2 else []
    return half + mid + half[::-1]


def insert(s, ch, pos):
    return s[:pos] + [ch] + s[pos:]


if i == 1:  # sample: one letter fixes it
    emit("kayaks")
elif i == 2:  # sample: no single letter fixes it
    emit("parrot")
elif i == 3:  # one letter
    emit("q")
elif i == 4:  # two different letters: drop either
    emit("ab")
elif i == 5:  # already reads the same both ways
    emit("".join(pal(41, "abc")))
elif i == 6:  # only the right-hand removal works at the first mismatch
    emit("cbbcc")  # skipping the left letter fails, skipping the right one works
elif i <= 9:  # small: palindrome plus one stray letter (YES) or two (mostly NO)
    s = pal(rnd.randint(6, 40), "ab")
    for _ in range(i - 6):
        s = insert(s, rnd.choice("ab"), rnd.randint(0, len(s)))
    emit("".join(s))
elif i == 10:  # max, all the same letter
    emit("z" * MAXN)
elif i == 11:  # max, palindrome over {a, b} plus one stray letter: YES
    s = pal(MAXN - 1, "ab")
    emit("".join(insert(s, rnd.choice("ab"), rnd.randint(0, len(s)))))
elif i == 12:  # max, palindrome plus two strays: NO almost surely
    s = pal(MAXN - 2, "ab")
    s = insert(s, "a", MAXN // 3)
    emit("".join(insert(s, "b", 2 * MAXN // 3)))
elif i == 13:  # max, a's with b at n/4 and c near 3n/4: every removal fails deep inside (naive killer)
    s = ["a"] * MAXN
    s[MAXN // 4] = "b"
    s[3 * MAXN // 4 + 7] = "c"
    emit("".join(s))
elif i == 14:  # max, a's with one b off-centre: removing the b fixes it
    s = ["a"] * MAXN
    s[MAXN // 4] = "b"
    emit("".join(s))
else:  # max random letters
    emit("".join(rnd.choice("abcdefghijklmnopqrstuvwxyz") for _ in range(MAXN)))
