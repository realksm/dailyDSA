import sys


def solve(n: int, rating: list[int]) -> int:
    # Segment i is the minimum of L * R stretches: L left ends back to the previous strictly smaller
    # rating, R right ends up to the next smaller-or-equal one (ties counted on one side only).
    # Both come from one stack pass: popping i at j means j is i's next smaller-or-equal.
    MOD = 1_000_000_007
    r = rating + [0]  # a 0 at the end pops everything
    st = [-1]  # left wall, never popped
    total = 0
    for j, x in enumerate(r):
        while len(st) > 1 and r[st[-1]] >= x:
            i = st.pop()
            total += r[i] * (i - st[-1]) * (j - i)
        st.append(j)
    return total % MOD


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    rating = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, rating)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
