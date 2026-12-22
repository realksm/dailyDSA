import java.io.*;
import java.util.*;

public class Main {
    static long solve(int n, long[] height) {
        // The best poster is as tall as the lowest building it covers. Keep a stack of buildings with
        // heights rising to the top; when a lower building arrives it is the right boundary of every
        // taller one it pops, and the stack entry below each popped one is its left boundary.
        int[] st = new int[n + 1];
        int top = 0;
        long best = 0;
        for (int i = 0; i <= n; i++) {
            long h = i < n ? height[i] : 0;  // a 0 at the end pops everything
            while (top > 0 && height[st[top - 1]] >= h) {
                long tall = height[st[--top]];
                int left = top == 0 ? -1 : st[top - 1];
                best = Math.max(best, tall * (i - left - 1));
            }
            st[top++] = i;
        }
        return best;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        long[] height = new long[n];
        for (int _i = 0; _i < height.length; _i++) height[_i] = in.nextLong();
        out.println(solve(n, height));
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
