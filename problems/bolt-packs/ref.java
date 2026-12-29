import java.io.*;
import java.util.*;

public class Main {
    static long solve(int n, int m, int[] size, long[] price) {
        // Two tables over the number of bolts: voucher still in hand, and voucher used. The last pack was
        // paid (stay in the same table) or it was the free one (come from "in hand" at no cost): O(n * m).
        final long INF = Long.MAX_VALUE / 4;
        long[] inHand = new long[n + 1], used = new long[n + 1];
        Arrays.fill(inHand, INF);
        Arrays.fill(used, INF);
        inHand[0] = 0;
        for (int x = 1; x <= n; x++)
            for (int j = 0; j < m; j++) {
                if (size[j] > x) continue;
                int rest = x - size[j];
                inHand[x] = Math.min(inHand[x], inHand[rest] + price[j]);
                used[x] = Math.min(used[x], Math.min(used[rest] + price[j], inHand[rest]));
            }
        return used[n] >= INF ? -1 : used[n];
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int m = in.nextInt();
        int[] size = new int[m];
        for (int _i = 0; _i < size.length; _i++) size[_i] = in.nextInt();
        long[] price = new long[m];
        for (int _i = 0; _i < price.length; _i++) price[_i] = in.nextLong();
        out.println(solve(n, m, size, price));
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
