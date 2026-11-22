import sys


def solve(n: int, target: int, raised: list[int]) -> int:
    # Grow the window to the right; whenever its total reaches T, record its length and drop days
    # from the left while it still does. Every amount is positive, so each day enters and leaves once.
    total = 0
    best = n + 1
    l = 0
    for r in range(n):
        total += raised[r]
        while total >= target:
            if r - l + 1 < best:
                best = r - l + 1
            total -= raised[l]
            l += 1
    return 0 if best > n else best


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    target = int(next(_it))
    raised = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, target, raised)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
