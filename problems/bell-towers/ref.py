import sys
from heapq import heapify, heapreplace


def solve(n: int, k: int, a: list[int], d: list[int]) -> int:
    # One heap entry per bell: its next ring, then its number. The smallest entry is the next ring of all;
    # the same bell goes back in with its following ring: O(n + k log n).
    rings = [(time, bell) for bell, time in enumerate(a)]
    heapify(rings)
    for _ in range(k - 1):
        time, bell = rings[0]
        heapreplace(rings, (time + d[bell], bell))
    return rings[0][1] + 1


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    k = int(next(_it))
    a = [int(next(_it)) for _ in range(n)]
    d = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, k, a, d)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
