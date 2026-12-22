import sys


def solve(n: int, price: list[int]) -> int:
    # Stack of items still waiting for a discount (prices rise towards the top). A new item is the
    # first cheap-enough one for every waiting item priced >= it: pop those and take it off.
    total = 0
    st = []  # prices of the waiting items
    for p in price:
        total += p
        while st and st[-1] >= p:
            st.pop()
            total -= p
        st.append(p)
    return total


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    price = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, price)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
