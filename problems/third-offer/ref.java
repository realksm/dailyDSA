import java.io.*;
import java.util.*;

public class Main {
    static int[] solve(int n, int[] p) {
        // cheap: max-heap with the ceil(i / 3) cheapest offers, so its top is the answer. rest: min-heap with
        // the others. Each offer goes to its side, then at most one offer crosses the border: O(n log n).
        PriorityQueue<Integer> cheap = new PriorityQueue<>(Comparator.reverseOrder());
        PriorityQueue<Integer> rest = new PriorityQueue<>();
        int[] fair = new int[n];
        for (int i = 1; i <= n; i++) {
            int x = p[i - 1], want = (i + 2) / 3;
            if (!cheap.isEmpty() && x <= cheap.peek()) cheap.add(x);
            else rest.add(x);
            if (cheap.size() > want) rest.add(cheap.poll());
            if (cheap.size() < want) cheap.add(rest.poll());
            fair[i - 1] = cheap.peek();
        }
        return fair;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int[] p = new int[n];
        for (int _i = 0; _i < p.length; _i++) p[_i] = in.nextInt();
        int[] _res = solve(n, p);
        for (int _i = 0; _i < _res.length; _i++) {
            if (_i > 0) out.print(' ');
            out.print(_res[_i]);
        }
        out.println();
        out.flush();
    }

    static final PrintWriter out = new PrintWriter(new BufferedWriter(new OutputStreamWriter(System.out), 1 << 16));

    /** Fast whitespace-separated token reader. */
    static final class FastReader {
        private final InputStream in;
        private final byte[] buf = new byte[1 << 16];
        private int len = 0, ptr = 0;

        FastReader(InputStream in) { this.in = in; }

        private int read() throws IOException {
            if (ptr == len) { len = in.read(buf, 0, buf.length); ptr = 0; if (len <= 0) return -1; }
            return buf[ptr++] & 0xff;
        }

        private int skip() throws IOException {
            int c = read();
            while (c != -1 && c <= ' ') c = read();
            return c;
        }

        String next() throws IOException {
            StringBuilder sb = new StringBuilder();
            for (int c = skip(); c > ' '; c = read()) sb.append((char) c);
            return sb.toString();
        }

        long nextLong() throws IOException {
            int c = skip();
            boolean neg = c == '-';
            if (neg) c = read();
            long r = 0;
            while (c >= '0' && c <= '9') { r = r * 10 + (c - '0'); c = read(); }
            return neg ? -r : r;
        }

        int nextInt() throws IOException { return (int) nextLong(); }
    }
}
