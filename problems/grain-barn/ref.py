import sys


def solve(n: int, k: int, p: list[int]) -> int:
    # done[i]: best profit with the barn empty after day i. hold: best balance with a load in the barn.
    # Buying on day i needs every sale by day i - k - 1, so it starts from done[i - k - 1]: O(n).
    done = [0] * (n + 1)
    hold = -(10**18)
    for i, x in enumerate(p, 1):
        done[i] = max(done[i - 1], hold + x)
        before = done[i - k - 1] if i - k - 1 > 0 else 0
        hold = max(hold, before - x)
    return done[n]


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    k = int(next(_it))
    p = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, k, p)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
