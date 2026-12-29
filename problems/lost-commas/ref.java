import java.io.*;
import java.util.*;

public class Main {
    static int solve(int n, int k, String s) {
        // ways[i]: readings of the first i digits. Every ticket number that starts there passes them on to
        // the place where it ends. A number has at most 10 digits: O(10 * n).
        final int MOD = 1_000_000_007;
        int[] ways = new int[n + 1];
        ways[0] = 1;
        for (int start = 0; start < n; start++) {
            if (s.charAt(start) == '0' || ways[start] == 0) continue;
            long value = 0;
            for (int end = start; end < n; end++) {
                value = value * 10 + (s.charAt(end) - '0');
                if (value > k) break;
                ways[end + 1] = (ways[end + 1] + ways[start]) % MOD;
            }
        }
        return ways[n];
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int k = in.nextInt();
        String s = in.next();
        out.println(solve(n, k, s));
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
