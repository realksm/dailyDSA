import java.io.*;
import java.util.*;

public class Main {
    static int solve(int n, int m, int k, int[] lit) {
        // If m spots exist on some day, they still exist on every later day. Binary search the first good
        // day in [1, latest d]; a day is checked with one scan that closes a spot after each k lit lanterns.
        if ((long) m * k > n) return -1;
        int lo = 1, hi = 0;  // hi always works
        for (int x : lit) hi = Math.max(hi, x);
        while (lo < hi) {
            int day = lo + (hi - lo) / 2;
            long spots = 0;
            int run = 0;
            for (int x : lit) {
                if (x <= day) {
                    if (++run == k) { spots++; run = 0; }
                } else run = 0;
            }
            if (spots >= m) hi = day;
            else lo = day + 1;
        }
        return lo;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int m = in.nextInt();
        int k = in.nextInt();
        int[] lit = new int[n];
        for (int _i = 0; _i < lit.length; _i++) lit[_i] = in.nextInt();
        out.println(solve(n, m, k, lit));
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
