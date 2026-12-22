import java.io.*;
import java.util.*;

public class Main {
    static long solve(int n, long[] voice) {
        // With singer i as the quietest voice, the section should be as wide as possible: everything
        // between the nearest quieter singers on both sides (all voices are positive). A stack finds both
        // boundaries in one pass; prefix sums give each section's total in O(1).
        long[] pre = new long[n + 1];
        for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + voice[i];
        int[] st = new int[n + 1];
        int top = 0;
        long best = 0;
        for (int j = 0; j <= n; j++) {
            while (top > 0 && (j == n || voice[st[top - 1]] >= voice[j])) {
                int i = st[--top];
                int left = top == 0 ? -1 : st[top - 1];
                best = Math.max(best, voice[i] * (pre[j] - pre[left + 1]));
            }
            st[top++] = j;
        }
        return best;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        long[] voice = new long[n];
        for (int _i = 0; _i < voice.length; _i++) voice[_i] = in.nextLong();
        out.println(solve(n, voice));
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
