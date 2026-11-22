import sys


def solve(n: int, k: int, days: str) -> int:
    # Keep a window with at most k bad days: add the next day, and while it holds k + 1 bad days,
    # drop days from the left. The longest window seen is the answer. O(n).
    bad = best = l = 0
    for r in range(n):
        if days[r] == "B":
            bad += 1
            while bad > k:
                if days[l] == "B":
                    bad -= 1
                l += 1
        if r - l + 1 > best:
            best = r - l + 1
    return best


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    k = int(next(_it))
    days = next(_it).decode()
    _out.append(str(solve(n, k, days)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
