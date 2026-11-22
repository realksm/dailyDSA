The town fair asked Benno to paint a banner with a word that reads the same from both ends, like `level` or `noon`. He painted $n$ lowercase letters, but in a hurry, and now he isn't sure the word still works.

There is time to scrape off **at most one** letter; the remaining letters close up and keep their order. For example, `radkar` doesn't read the same both ways, but scraping off the `k` leaves `radar`, which does. No single letter can be scraped off `lemon` to fix it.

Can the banner be made to read the same from both ends?

## Input

The first line contains an integer $n$: the number of letters.

The second line contains a string of $n$ lowercase English letters: the banner.

## Output

Print `YES` if the banner reads the same from both ends after removing at most one letter (possibly none), and `NO` otherwise.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- The banner consists of lowercase English letters.
