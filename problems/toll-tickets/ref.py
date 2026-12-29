import sys


def solve(n: int, k: int, p: list[int]) -> int:
    # cost[i]: least price for the first i sections. The last one was paid alone, or on a joint ticket with
    # the one before it, so two earlier values are enough: O(n).
    cost = [0] * (n + 1)
    cost[1] = p[0]
    for i in range(2, n + 1):
        alone = cost[i - 1] + p[i - 1]
        joint = cost[i - 2] + max(p[i - 2], p[i - 1]) + k
        cost[i] = min(alone, joint)
    return cost[n]


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    k = int(next(_it))
    p = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, k, p)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
