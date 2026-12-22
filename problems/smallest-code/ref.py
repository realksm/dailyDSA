import sys


def solve(n: int, k: int, digits: str) -> str:
    # Greedy with a stack of kept digits: a digit followed by a smaller one should go, since the
    # smaller digit then moves one place left. Pop while deletions remain, then cut the rest off the end.
    st = []
    left = k
    for d in digits:
        while left and st and st[-1] > d:
            st.pop()
            left -= 1
        st.append(d)
    if left:
        del st[-left:]
    return "".join(st).lstrip("0") or "0"


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    k = int(next(_it))
    digits = next(_it).decode()
    _out.append(str(solve(n, k, digits)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
