import sys
from collections import Counter


def solve(n: int, weight: list[int]) -> int:
    # Group equal weights. Walking the distinct weights upwards, keep the best total with the
    # previous weight taken (take) and not taken (skip). A weight next to the previous one (+1) can only
    # follow skip; after a bigger gap it can follow either. O(n log n).
    take = skip = 0
    prev = -2
    for w, cnt in sorted(Counter(weight).items()):
        best = take if take > skip else skip
        take = (skip if w == prev + 1 else best) + w * cnt
        skip = best
        prev = w
    return max(take, skip)


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    weight = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, weight)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
