import sys


def solve(n: int, m: int, size: list[int], price: list[int]) -> int:
    # Two tables over the number of bolts: voucher still in hand, and voucher used. The last pack was paid
    # (stay in the same table) or it was the free one (come from "in hand" at no cost): O(n * m).
    inf = 10**18
    in_hand = [inf] * (n + 1)
    used = [inf] * (n + 1)
    in_hand[0] = 0
    packs = sorted(zip(size, price))
    for x in range(1, n + 1):
        hand = free = inf
        for s, t in packs:
            if s > x:
                break
            a = in_hand[x - s]
            b = used[x - s] + t
            if a < free:
                free = a
            if b < free:
                free = b
            if a + t < hand:
                hand = a + t
        in_hand[x] = hand
        used[x] = free
    return used[n] if used[n] < inf else -1


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    m = int(next(_it))
    size = [int(next(_it)) for _ in range(m)]
    price = [int(next(_it)) for _ in range(m)]
    _out.append(str(solve(n, m, size, price)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
