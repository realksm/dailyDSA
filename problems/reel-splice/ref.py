import sys
import heapq


def solve(n: int, reel: list[int]) -> int:
    # Each metre is wound once per join it takes part in, so short reels should be joined early:
    # always join the two shortest reels (a min-heap) and put the result back. O(n log n).
    heap = reel[:]
    heapq.heapify(heap)
    pop, replace = heapq.heappop, heapq.heapreplace
    cost = 0
    while len(heap) > 1:
        a = pop(heap)
        joined = a + heap[0]
        replace(heap, joined)
        cost += joined
    return cost


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    reel = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, reel)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
