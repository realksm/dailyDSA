import sys


def solve(n: int, p: list[int]) -> int:
    # Three best totals after each night: off tonight, first night in a row, second night in a row.
    # Each one only needs the three totals of the night before: O(n).
    off = first = second = 0
    for pay in p:
        off, first, second = max(off, first, second), off + pay, first + pay
    return max(off, first, second)


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    p = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, p)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
