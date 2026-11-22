import sys


def solve(t: int, lengths: list[int]) -> list[int]:
    # The first metre is either one slab across (n - 1 metres left) or the start of two slabs along
    # (n - 2 left), so ways[n] = ways[n - 1] + ways[n - 2]. Fill the table once up to the longest path.
    MOD = 1_000_000_007
    top = max(lengths)
    ways = [1] * (top + 1)
    a = b = 1  # ways[k - 2], ways[k - 1]
    for k in range(2, top + 1):
        a, b = b, (a + b) % MOD
        ways[k] = b
    return [ways[x] for x in lengths]


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    t = int(next(_it))
    lengths = [int(next(_it)) for _ in range(t)]
    _out.append(" ".join(map(str, solve(t, lengths))))
    sys.stdout.write("\n".join(_out) + "\n")


main()
