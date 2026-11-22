import sys
import heapq


def solve(n: int, k: int, point: list[list[int]]) -> list[int]:
    # Keep the k best parcels seen so far in a max-heap keyed by (distance, number) (stored negated, as
    # heapq is a min-heap): a new parcel that beats the worst one on top replaces it. O(n log k).
    heap = []
    push, replace = heapq.heappush, heapq.heapreplace
    for i, (x, y) in enumerate(point):
        key = (-(x * x + y * y), -i)
        if len(heap) < k:
            push(heap, key)
        elif key > heap[0]:
            replace(heap, key)
    heap.sort(reverse=True)
    return [1 - j for _, j in heap]


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    k = int(next(_it))
    point = [[int(next(_it)) for _ in range(2)] for _ in range(n)]
    _out.append(" ".join(map(str, solve(n, k, point))))
    sys.stdout.write("\n".join(_out) + "\n")


main()
