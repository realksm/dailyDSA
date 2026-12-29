import java.io.*;
import java.util.*;

public class Main {
    static int solve(int n, int k, long[] a, long[] d) {
        // One heap entry per bell: its next ring, then its number. The smallest entry is the next ring of
        // all; the same bell goes back in with its following ring: O((n + k) log n).
        PriorityQueue<long[]> next = new PriorityQueue<>((x, y) ->
            x[0] != y[0] ? Long.compare(x[0], y[0]) : Long.compare(x[1], y[1]));
        for (int i = 0; i < n; i++) next.add(new long[] {a[i], i});
        for (int ring = 1; ring < k; ring++) {
            long[] top = next.poll();
            top[0] += d[(int) top[1]];
            next.add(top);
        }
        return (int) next.peek()[1] + 1;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int k = in.nextInt();
        long[] a = new long[n];
        for (int _i = 0; _i < a.length; _i++) a[_i] = in.nextLong();
        long[] d = new long[n];
        for (int _i = 0; _i < d.length; _i++) d[_i] = in.nextLong();
        out.println(solve(n, k, a, d));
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
