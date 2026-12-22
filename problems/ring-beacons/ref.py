import sys


def solve(n: int, height: list[int]) -> list[int]:
    # Walk the ring twice (index i, beacon i % n). The stack holds beacons still waiting for a taller
    # one, heights falling to the top; a taller beacon answers them all. Push only on the first lap.
    steps = [-1] * n
    st = []
    for i, h in enumerate(height + height):
        while st and height[st[-1]] < h:
            j = st.pop()
            steps[j] = i - j
        if i < n:
            st.append(i)
    return steps


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    height = [int(next(_it)) for _ in range(n)]
    _out.append(" ".join(map(str, solve(n, height))))
    sys.stdout.write("\n".join(_out) + "\n")


main()
