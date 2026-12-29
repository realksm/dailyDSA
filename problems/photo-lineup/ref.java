import java.io.*;
import java.util.*;

public class Main {
    static int solve(int n, int[] h) {
        // last[len]: the smallest last height of a kept line with len + 1 people. These never go down, so
        // each person finds their place by binary search: O(n log n).
        int[] last = new int[n];
        int kept = 0;
        for (int x : h) {
            int lo = 0, hi = kept; // the first position with last > x, or kept
            while (lo < hi) {
                int mid = (lo + hi) >>> 1;
                if (last[mid] > x) hi = mid;
                else lo = mid + 1;
            }
            last[lo] = x;
            if (lo == kept) kept++;
        }
        return n - kept;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int[] h = new int[n];
        for (int _i = 0; _i < h.length; _i++) h[_i] = in.nextInt();
        out.println(solve(n, h));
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
