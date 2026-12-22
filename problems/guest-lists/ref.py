import sys


def solve(n: int, m: int, first: list[int], second: list[int]) -> int:
    # Walk both sorted lists at once: the smaller of the two current numbers can't be on the
    # other list any more, so move past it; equal numbers are a shared guest. O(n + m).
    i = j = both = 0
    while i < n and j < m:
        x, y = first[i], second[j]
        if x < y:
            i += 1
        elif x > y:
            j += 1
        else:
            both += 1
            i += 1
            j += 1
    return both


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    m = int(next(_it))
    first = [int(next(_it)) for _ in range(n)]
    second = [int(next(_it)) for _ in range(m)]
    _out.append(str(solve(n, m, first, second)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
