import sys


def solve(n: int, height: list[int]) -> list[int]:
    # Go from the back of the line, keeping a stack of heights falling towards the top.
    # Spectator i sees every shorter one it pops (nothing between them was taller), plus the taller one
    # left on top, if any. Each spectator is pushed and popped once: O(n).
    seen = [0] * n
    st = []
    for i in range(n - 1, -1, -1):
        h = height[i]
        c = 0
        while st and st[-1] < h:
            st.pop()
            c += 1
        seen[i] = c + 1 if st else c
        st.append(h)
    return seen


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    height = [int(next(_it)) for _ in range(n)]
    _out.append(" ".join(map(str, solve(n, height))))
    sys.stdout.write("\n".join(_out) + "\n")


main()
