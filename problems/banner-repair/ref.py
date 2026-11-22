import sys


def reads_same(s, l, r):
    t = s[l:r + 1]
    return t == t[::-1]


def solve(n: int, banner: str) -> bool:
    # Walk in from both ends. At the first mismatch one of the two letters must go:
    # skip the left one or the right one and check that the rest reads the same. O(n).
    l, r = 0, n - 1
    while l < r and banner[l] == banner[r]:
        l += 1
        r -= 1
    if l >= r:
        return True
    return reads_same(banner, l + 1, r) or reads_same(banner, l, r - 1)


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    banner = next(_it).decode()
    _out.append("YES" if solve(n, banner) else "NO")
    sys.stdout.write("\n".join(_out) + "\n")


main()
