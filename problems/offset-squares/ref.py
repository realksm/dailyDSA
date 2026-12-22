import sys


def solve(n: int, offset: list[int]) -> list[int]:
    # The largest square sits at one of the two ends (most negative or most positive offset).
    # Compare the two ends, put the bigger square at the back of the answer and move that pointer in.
    sq = [0] * n
    l, r = 0, n - 1
    for w in range(n - 1, -1, -1):
        a = offset[l] * offset[l]
        b = offset[r] * offset[r]
        if a > b:
            sq[w] = a
            l += 1
        else:
            sq[w] = b
            r -= 1
    return sq


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    offset = [int(next(_it)) for _ in range(n)]
    _out.append(" ".join(map(str, solve(n, offset))))
    sys.stdout.write("\n".join(_out) + "\n")


main()
