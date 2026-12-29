import java.io.*;
import java.util.*;

public class Main {
    static int solve(int r, int c, String[] grid) {
        // 0-1 breadth-first search: free steps go to the front of the deque and paid ones to the back, so
        // blocks come out in order of tickets, without a heap: O(r * c).
        int[] tickets = new int[r * c];
        Arrays.fill(tickets, Integer.MAX_VALUE);
        boolean[] done = new boolean[r * c];
        ArrayDeque<Integer> dq = new ArrayDeque<>();
        tickets[0] = 0;
        dq.add(0);
        int[] dy = {-1, 1, 0, 0}, dx = {0, 0, -1, 1};
        while (!dq.isEmpty()) {
            int cell = dq.pollFirst();
            if (done[cell]) continue; // an older, dearer entry
            done[cell] = true;
            int y = cell / c, x = cell % c;
            for (int d = 0; d < 4; d++) {
                int ny = y + dy[d], nx = x + dx[d];
                if (ny < 0 || ny >= r || nx < 0 || nx >= c) continue;
                int cost = grid[ny].charAt(nx) != grid[y].charAt(x) ? 1 : 0, next = ny * c + nx;
                if (tickets[cell] + cost >= tickets[next]) continue;
                tickets[next] = tickets[cell] + cost;
                if (cost == 1) dq.addLast(next);
                else dq.addFirst(next);
            }
        }
        return tickets[r * c - 1];
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int r = in.nextInt();
        int c = in.nextInt();
        String[] grid = new String[r];
        for (int _i = 0; _i < grid.length; _i++) grid[_i] = in.next();
        out.println(solve(r, c, grid));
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
