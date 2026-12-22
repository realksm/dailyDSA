import java.io.*;
import java.util.*;

public class Main {
    static int solve(int n, long target, long[] raised) {
        // Grow the window to the right; whenever its total reaches T, record its length and drop days
        // from the left while it still does. Every amount is positive, so each day enters and leaves once.
        long sum = 0;
        int best = 0, l = 0;
        for (int r = 0; r < n; r++) {
            sum += raised[r];
            while (sum >= target) {
                if (best == 0 || r - l + 1 < best) best = r - l + 1;
                sum -= raised[l++];
            }
        }
        return best;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        long target = in.nextLong();
        long[] raised = new long[n];
        for (int _i = 0; _i < raised.length; _i++) raised[_i] = in.nextLong();
        out.println(solve(n, target, raised));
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
