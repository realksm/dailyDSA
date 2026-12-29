import sys


def solve(n: int, k: int, s: str) -> int:
    # ways[i]: readings of the first i digits. Every ticket number that starts there passes them on to the
    # place where it ends. A number has at most 10 digits: O(10 * n).
    mod = 1_000_000_007
    digits = [int(ch) for ch in s]
    ways = [0] * (n + 1)
    ways[0] = 1
    for start in range(n):
        here = ways[start] % mod
        if digits[start] == 0 or here == 0:
            continue
        value = 0
        for end in range(start, n):
            value = value * 10 + digits[end]
            if value > k:
                break
            ways[end + 1] += here
    return ways[n] % mod


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    k = int(next(_it))
    s = next(_it).decode()
    _out.append(str(solve(n, k, s)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
