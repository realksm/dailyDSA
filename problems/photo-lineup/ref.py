import sys
from bisect import bisect_right


def solve(n: int, h: list[int]) -> int:
    # last[len]: the smallest last height of a kept line with len + 1 people. These never go down, so each
    # person finds their place by binary search: O(n log n).
    last = []
    for x in h:
        at = bisect_right(last, x)  # first one strictly taller
        if at == len(last):
            last.append(x)
        else:
            last[at] = x
    return n - len(last)


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    h = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, h)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
