window.TOPICS = [
  /* ===================== FAMILY 1: LINEAR & RANGE ===================== */
  {
    id: "arrays", n: 1, fam: 1, weakOrder: 9,
    name: "Arrays & Hashing",
    gloss: "Trade O(n) space for O(1) lookup. Picking the right key collapses O(n²) into O(n).",
    bfToOpt: "Brute force runs a nested loop asking 'have I seen a matching element?' in O(n²). Storing previously seen values/complements/signatures in a hash map answers that lookup in O(1), yielding O(n).",
    model: "Ask: what derived fact would make the inner loop unnecessary if looked up instantly? Store that as the key (complement, sorted/count signature, or set membership so you only start counting at sequence heads).",
    seniorSay: "Before coding: \"The naive approach is O(n²) checking all pairs. If O(n) extra space is acceptable, I can hash [key] → [value] to bring this to O(n) single pass.\"",
    followUp: "What if the input is too large to fit in memory (streaming or external sort), or what if O(1) extra space is required (cyclic sort / index-as-hash)?",
    cues: ["Unsorted array needing pairs, duplicates, or frequencies", "Grouping items by a derived signature", "O(n²) brute force repeating the same membership check"],
    no: ["Sorted array needing pairs → Two Pointers is O(1) space", "Order-sensitive 'next greater' → Monotonic Stack", "Top K on a stream → Heap"],
    templates: [
      {
        label: "Complement lookup & Grouping by count-tuple",
        py: `from collections import defaultdict, Counter

# Two Sum: check BEFORE insert so element never pairs with itself
pos = {}
for i, x in enumerate(nums):
    if target - x in pos:
        return [pos[target - x], i]
    pos[x] = i

# Group Anagrams: O(n * L) using 26-count tuple key
groups = defaultdict(list)
for s in strs:
    cnt = [0] * 26
    for ch in s: cnt[ord(ch) - ord('a')] += 1
    groups[tuple(cnt)].append(s)`,
        cs: `// Two Sum: check BEFORE insert so element never pairs with itself
var pos = new Dictionary<int, int>();
for (int i = 0; i < nums.Length; i++) {
    if (pos.TryGetValue(target - nums[i], out int j))
        return new[] { j, i };
    pos[nums[i]] = i;
}

// Group Anagrams: O(n * L) using 26-count string key
var groups = new Dictionary<string, IList<string>>();
foreach (var s in strs) {
    var cnt = new int[26];
    foreach (char ch in s) cnt[ch - 'a']++;
    string key = string.Join("#", cnt);
    if (!groups.ContainsKey(key)) groups[key] = new List<string>();
    groups[key].Add(s);
}`
      },
      {
        label: "Bucket Sort — Top K Frequent in O(n)",
        py: `count = Counter(nums)
buckets = [[] for _ in range(len(nums) + 1)]
for val, c in count.items():
    buckets[c].append(val)
out = []
for c in range(len(buckets) - 1, 0, -1):
    for val in buckets[c]:
        out.append(val)
        if len(out) == k: return out`,
        cs: `var count = new Dictionary<int, int>();
foreach (int x in nums) count[x] = count.GetValueOrDefault(x) + 1;
var buckets = new List<int>[nums.Length + 1];
foreach (var (val, c) in count)
    (buckets[c] ??= new List<int>()).Add(val);
var outList = new List<int>();
for (int c = buckets.Length - 1; c > 0 && outList.Count < k; c--)
    if (buckets[c] != null)
        foreach (int v in buckets[c]) {
            outList.Add(v);
            if (outList.Count == k) return outList.ToArray();
        }`
      }
    ],
    bigo: ["Lookup O(1) avg", "Pass O(n)", "Space O(n)", "Bucket sort O(n)"],
    pitfalls: [
      ["Insert-before-check in Two Sum", "Inserting pos[x] = i before checking target - x lets an element pair with itself on [3, 3] with target 6."],
      ["Python list keys are unhashable", "Convert lists to tuple(cnt) before using as dict keys. In C#, arrays compare by reference — join into a string key."]
    ],
    probs: [
      { id: 217, t: "Contains Duplicate", s: "contains-duplicate", d: "e", tgt: 3, core: true, why: "Set membership reflex." },
      { id: 242, t: "Valid Anagram", s: "valid-anagram", d: "e", tgt: 4, core: true, why: "Counter equality vs 26-array." },
      { id: 1, t: "Two Sum", s: "two-sum", d: "e", tgt: 4, core: true, why: "Complement key + check-before-insert." },
      { id: 49, t: "Group Anagrams", s: "group-anagrams", d: "m", tgt: 7, core: true, why: "O(n·L) count-tuple key instead of sorting." },
      { id: 347, t: "Top K Frequent Elements", s: "top-k-frequent-elements", d: "m", tgt: 8, core: true, why: "O(n) bucket sort beats O(n log k) heap." },
      { id: 271, t: "Encode and Decode Strings", s: "encode-and-decode-strings", d: "m", tgt: 8, core: false, why: "Length-prefix framing (real protocol design)." },
      { id: 238, t: "Product of Array Except Self", s: "product-of-array-except-self", d: "m", tgt: 8, core: true, why: "Prefix & suffix passes without division." },
      { id: 36, t: "Valid Sudoku", s: "valid-sudoku", d: "m", tgt: 9, core: false, why: "Row, col, and (r//3, c//3) box sets." },
      { id: 128, t: "Longest Consecutive Sequence", s: "longest-consecutive-sequence", d: "m", tgt: 9, core: true, why: "Only start counting when (x - 1) is not in set." },
      { id: 41, t: "First Missing Positive", s: "first-missing-positive", d: "h", tgt: 20, core: false, why: "O(1) space cyclic swap (index-as-hash)." }
    ],
    gate: [
      "I wrote Group Anagrams using an O(L) count key in Python without looking up tuple()",
      "I explained why Longest Consecutive Sequence is O(n) despite having an inner while loop",
      "I solved Top K Frequent in O(n) using bucket sort"
    ]
  },
  {
    id: "prefix", n: 2, fam: 1, weakOrder: 10,
    name: "Prefix Sums & Counting",
    gloss: "Precompute cumulative state so any range query becomes one subtraction — rescues you when negatives break sliding window.",
    bfToOpt: "Checking every subarray (i..j) takes O(n²). Because sum(i..j) = P[j] - P[i-1], we only need to look up how many earlier prefixes equalled (running - k) in O(1) via a hash map.",
    model: "Rewrite a subarray property on (i, j] as a relation between P[i] and P[j]. For COUNTS store frequency of each prefix; for LONGEST store only the FIRST index where each prefix occurred. Always seed {0: 1} (or {0: -1}).",
    seniorSay: "Before coding: \"Because negative numbers are allowed, sliding window monotonicity breaks. I'll track running prefix sums in a hash map seeded with {0: 1} for empty prefixes — O(n) time and space.\"",
    followUp: "What if elements update between range queries? (Switch to a Fenwick / Binary Indexed Tree or Segment Tree for O(log n) updates & queries.)",
    cues: ["Subarray sums to exact K with negative numbers", "Repeated range-sum queries on static 1-D or 2-D arrays", "Subarrays with equal counts of two values (re-encode 0 as -1)", "Subarray sums divisible by K (key on running % k)"],
    no: ["All positive numbers + shortest/longest sum ≥ K → Sliding Window is O(1) space", "Frequent point updates between queries → Fenwick / Segment Tree"],
    templates: [
      {
        label: "Count subarrays = K & Longest equal 0s/1s",
        py: `from collections import defaultdict

# Count subarrays summing to k
seen = defaultdict(int)
seen[0] = 1                         # empty prefix — never forget
running = res = 0
for x in nums:
    running += x
    res += seen[running - k]
    seen[running] += 1

# Longest subarray with equal 0s and 1s (store FIRST index only)
first = {0: -1}
running = best = 0
for i, x in enumerate(nums):
    running += 1 if x == 1 else -1
    if running in first: best = max(best, i - first[running])
    else: first[running] = i`,
        cs: `// Count subarrays summing to k
var seen = new Dictionary<int, int> { [0] = 1 }; // empty prefix
int running = 0, res = 0;
foreach (int x in nums) {
    running += x;
    res += seen.GetValueOrDefault(running - k);
    seen[running] = seen.GetValueOrDefault(running) + 1;
}

// Longest subarray with equal 0s and 1s (store FIRST index only)
var first = new Dictionary<int, int> { [0] = -1 };
int cur = 0, best = 0;
for (int i = 0; i < nums.Length; i++) {
    cur += nums[i] == 1 ? 1 : -1;
    if (first.TryGetValue(cur, out int prev)) best = Math.Max(best, i - prev);
    else first[cur] = i;
}`
      }
    ],
    bigo: ["Build O(n)", "Query O(1)", "2-D Prefix O(mn) build, O(1) query", "Space O(n)"],
    pitfalls: [
      ["Forgetting seen[0] = 1 (or first[0] = -1)", "Drops every valid subarray starting at index 0."],
      ["Negative modulo in C#", "In C#, ((running % k) + k) % k normalizes negative remainders. Python's running % k is already non-negative when k > 0."]
    ],
    probs: [
      { id: 303, t: "Range Sum Query — Immutable", s: "range-sum-query-immutable", d: "e", tgt: 4, core: false, why: "Padded prefix array P[r+1] - P[l]." },
      { id: 560, t: "Subarray Sum Equals K", s: "subarray-sum-equals-k", d: "m", tgt: 8, core: true, why: "Anchor problem. Handles negatives cleanly." },
      { id: 525, t: "Contiguous Array", s: "contiguous-array", d: "m", tgt: 8, core: true, why: "Encode 0 as -1 + store FIRST index." },
      { id: 974, t: "Subarray Sums Divisible by K", s: "subarray-sums-divisible-by-k", d: "m", tgt: 8, core: true, why: "Prefix remainder map." },
      { id: 523, t: "Continuous Subarray Sum", s: "continuous-subarray-sum", d: "m", tgt: 9, core: false, why: "Remainder map + length ≥ 2 check." },
      { id: 304, t: "Range Sum Query 2D — Immutable", s: "range-sum-query-2d-immutable", d: "m", tgt: 10, core: false, why: "2-D inclusion-exclusion with zero padding." }
    ],
    gate: [
      "I immediately spot when negative numbers disqualify Sliding Window and switch to Prefix + Map",
      "I never forget the empty-prefix seed ({0: 1} for counts, {0: -1} for longest)",
      "I solved Subarray Sum Equals K and Contiguous Array cold under 9 minutes"
    ]
  },
  {
    id: "twoptr", n: 3, fam: 1, weakOrder: 11,
    name: "Two Pointers",
    gloss: "Sorted order is information. Moving one pointer eliminates an entire slice of pairs in O(1) space.",
    bfToOpt: "Checking all pairs/triples is O(n²)/O(n³). When sorted, if a[l] + a[r] is too small, pairing a[l] with anything left of r is also too small — so l++ safely eliminates an entire row in O(1).",
    model: "Three arrangements: Converging (l=0, r=n-1), Same-direction read/write (in-place filter/dedupe), and Lockstep merge across two sorted arrays. Always state why advancing a pointer cannot skip the optimum.",
    seniorSay: "Before coding: \"Since the array is sorted (or sorting in O(n log n) is dominated by O(n²)), converging pointers give O(1) extra space. I'll dedupe both the anchor and the inner left pointer.\"",
    followUp: "How does Trapping Rain Water work in O(1) space without prefix/suffix arrays? (The smaller of leftMax/rightMax is the binding wall, so resolve that side and step inward.)",
    cues: ["Sorted input (or sorting is free)", "Pairs, triples, k-Sum, palindromes", "In-place partition, dedupe, or O(1) space requirement"],
    no: ["Unsorted and must preserve original indices → Hash Map", "Contiguous subarray with running aggregate → Sliding Window"],
    templates: [
      {
        label: "3Sum (fix anchor + converging + double dedupe)",
        py: `nums.sort()
res = []
for i in range(len(nums) - 2):
    if nums[i] > 0: break
    if i > 0 and nums[i] == nums[i - 1]: continue   # dedupe anchor
    l, r = i + 1, len(nums) - 1
    while l < r:
        s = nums[i] + nums[l] + nums[r]
        if s < 0: l += 1
        elif s > 0: r -= 1
        else:
            res.append([nums[i], nums[l], nums[r]])
            l += 1; r -= 1
            while l < r and nums[l] == nums[l - 1]: l += 1  # dedupe l`,
        cs: `Array.Sort(nums);
var res = new List<IList<int>>();
for (int i = 0; i < nums.Length - 2; i++) {
    if (nums[i] > 0) break;
    if (i > 0 && nums[i] == nums[i - 1]) continue;  // dedupe anchor
    int l = i + 1, r = nums.Length - 1;
    while (l < r) {
        int s = nums[i] + nums[l] + nums[r];
        if (s < 0) l++;
        else if (s > 0) r--;
        else {
            res.Add(new[] { nums[i], nums[l], nums[r] });
            l++; r--;
            while (l < r && nums[l] == nums[l - 1]) l++; // dedupe l
        }
    }
}`
      }
    ],
    bigo: ["Single pass O(n)", "With sort O(n log n)", "3Sum O(n²)", "Space O(1) aux"],
    pitfalls: [
      ["Missing one of the two 3Sum dedupe skips", "You must skip duplicate anchors AND duplicate l values after recording a hit."],
      ["l < r vs l <= r", "Distinct pairs use l < r. Off-by-one passes even-length tests and fails odd-length ones."]
    ],
    probs: [
      { id: 125, t: "Valid Palindrome", s: "valid-palindrome", d: "e", tgt: 4, core: true, why: "Converging with alphanumeric skip." },
      { id: 26, t: "Remove Duplicates from Sorted Array", s: "remove-duplicates-from-sorted-array", d: "e", tgt: 4, core: false, why: "Pure read/write same-direction pointers." },
      { id: 167, t: "Two Sum II — Sorted", s: "two-sum-ii-input-array-is-sorted", d: "m", tgt: 4, core: true, why: "Canonical converge vs hash map Two Sum." },
      { id: 11, t: "Container With Most Water", s: "container-with-most-water", d: "m", tgt: 7, core: true, why: "Always move the shorter wall — prove why out loud." },
      { id: 75, t: "Sort Colors", s: "sort-colors", d: "m", tgt: 8, core: false, why: "Dutch National Flag 3-pointer partition." },
      { id: 15, t: "3Sum", s: "3sum", d: "m", tgt: 10, core: true, why: "Must-know senior classic. Drill both dedupes." },
      { id: 42, t: "Trapping Rain Water", s: "trapping-rain-water", d: "h", tgt: 18, core: true, why: "Solve with O(1) two pointers (and know stack approach)." }
    ],
    gate: [
      "I can prove in 2 sentences why moving the shorter wall in Container With Most Water never misses the optimum",
      "I wrote 3Sum with both dedupe skips cleanly on the first try",
      "I solved Trapping Rain Water in O(n) time and O(1) space"
    ]
  },
  {
    id: "window", n: 4, fam: 1, weakOrder: 12,
    name: "Sliding Window",
    gloss: "One O(n) pass over contiguous ranges: expand right, shrink left, record at the right moment.",
    bfToOpt: "Re-evaluating every subarray [l..r] costs O(n²) or O(n³). When validity is monotone (expanding can only break it or satisfy it), each index enters and leaves the window at most once → O(n).",
    model: "The ONLY structural split: Longest valid window shrinks WHILE INVALID and records AFTER the while. Shortest valid window shrinks WHILE VALID and records INSIDE the while.",
    seniorSay: "Before coding: \"Because we want a contiguous subarray and the condition is monotone, I'll maintain a sliding window [l..r]. Each element is touched at most twice, giving O(n) time.\"",
    followUp: "How do you maintain the MAXIMUM of a sliding window of size k in O(n)? (Monotonic decreasing deque of indices — evict smaller from back, out-of-window from front.)",
    cues: ["Contiguous subarray or substring", "Longest / shortest / at most K distinct or replacements", "Fixed window size k"],
    no: ["Negative numbers with exact sum target → Prefix Sums", "Non-contiguous subsequence → DP"],
    templates: [
      {
        label: "Longest valid window & Monotonic Deque Max",
        py: `from collections import defaultdict, deque

# Longest valid window (e.g., at most k distinct)
cnt = defaultdict(int)
l = best = 0
for r, ch in enumerate(s):
    cnt[ch] += 1
    while len(cnt) > k:
        cnt[s[l]] -= 1
        if cnt[s[l]] == 0: del cnt[s[l]]   # delete stale 0 key!
        l += 1
    best = max(best, r - l + 1)

# Sliding Window Maximum (monotonic decreasing deque of indices)
dq, out = deque(), []
for r, x in enumerate(nums):
    while dq and nums[dq[-1]] < x: dq.pop()
    dq.append(r)
    if dq[0] <= r - k: dq.popleft()
    if r >= k - 1: out.append(nums[dq[0]])`,
        cs: `// Longest valid window (at most k distinct)
var cnt = new Dictionary<char, int>();
int l = 0, best = 0;
for (int r = 0; r < s.Length; r++) {
    cnt[s[r]] = cnt.GetValueOrDefault(s[r]) + 1;
    while (cnt.Count > k) {
        if (--cnt[s[l]] == 0) cnt.Remove(s[l]);
        l++;
    }
    best = Math.Max(best, r - l + 1);
}

// Sliding Window Maximum (LinkedList as deque of indices)
var dq = new LinkedList<int>();
var res = new List<int>();
for (int r = 0; r < nums.Length; r++) {
    while (dq.Count > 0 && nums[dq.Last.Value] < nums[r]) dq.RemoveLast();
    dq.AddLast(r);
    if (dq.First.Value <= r - k) dq.RemoveFirst();
    if (r >= k - 1) res.Add(nums[dq.First.Value]);
}`
      }
    ],
    bigo: ["Time O(n) amortised", "Space O(k) or O(alphabet)"],
    pitfalls: [
      ["Recording in the wrong place", "Longest = AFTER shrink loop. Shortest = INSIDE shrink loop."],
      ["Comparing whole maps each step in Min Window Substring", "Track integer have / need counters so each step is O(1), keeping total time O(n) instead of O(26n)."]
    ],
    probs: [
      { id: 121, t: "Best Time to Buy and Sell Stock", s: "best-time-to-buy-and-sell-stock", d: "e", tgt: 4, core: true, why: "Running min / 1-pass window." },
      { id: 3, t: "Longest Substring Without Repeating Characters", s: "longest-substring-without-repeating-characters", d: "m", tgt: 6, core: true, why: "Canonical longest-window template." },
      { id: 424, t: "Longest Repeating Character Replacement", s: "longest-repeating-character-replacement", d: "m", tgt: 9, core: true, why: "Understand why maxFreq never needs to shrink." },
      { id: 209, t: "Minimum Size Subarray Sum", s: "minimum-size-subarray-sum", d: "m", tgt: 7, core: true, why: "Canonical shortest-window (record inside while)." },
      { id: 567, t: "Permutation in String", s: "permutation-in-string", d: "m", tgt: 8, core: true, why: "Fixed-size window with match count." },
      { id: 1004, t: "Max Consecutive Ones III", s: "max-consecutive-ones-iii", d: "m", tgt: 7, core: false, why: "Cleanest at-most-K-zeros window." },
      { id: 76, t: "Minimum Window Substring", s: "minimum-window-substring", d: "h", tgt: 16, core: true, why: "Full have/need bookkeeping. Top senior hard." },
      { id: 239, t: "Sliding Window Maximum", s: "sliding-window-maximum", d: "h", tgt: 16, core: true, why: "Monotonic deque. Bridges windows & stacks." }
    ],
    gate: [
      "I know without hesitation whether to record inside or after the while loop",
      "I deleted zero-count keys in Python defaultdict cleanly",
      "I solved Minimum Window Substring using O(1) have/need tracking"
    ]
  },

  /* ===================== FAMILY 2: ORDER & SEARCH ===================== */
  {
    id: "bsearch", n: 5, fam: 2, weakOrder: 13,
    name: "Binary Search",
    gloss: "Halve any monotone search space — the real unlock is searching over candidate ANSWERS, not arrays.",
    bfToOpt: "Linear scan over n elements or candidate speeds costs O(n) or O(n·range). Whenever feasible(x) is monotone (F F F T T T), binary search finds the boundary in O(log(range) × cost(feasible)).",
    model: "Pick ONE leftmost-true template (lo < hi, hi = mid, lo = mid + 1) and never improvise boundaries under pressure. For rotated arrays, compare nums[mid] against nums[hi].",
    seniorSay: "Before coding: \"The answer lies in [lo, hi] and feasibility is monotone — if capacity X works, X+1 also works. I'll binary search the minimum feasible X in O(n log(maxVal)).\"",
    followUp: "In Median of Two Sorted Arrays, why do we binary search the partition of the SHORTER array? (Guarantees O(log min(m, n)) and prevents out-of-bounds index j in the longer array.)",
    cues: ["Sorted or rotated-sorted array", "\"Minimum X such that…\" or \"Maximum X such that…\"", "Constraints n up to 10⁹ or O(log n) required"],
    no: ["Predicate isn't monotone", "Unsorted with no orderable feasibility test"],
    templates: [
      {
        label: "Leftmost-True (Answer Search) & Rotated Minimum",
        py: `# Leftmost true: F F F T T T -> first T
lo, hi = min_possible, max_possible
while lo < hi:
    mid = (lo + hi) // 2
    if feasible(mid): hi = mid      # keep mid
    else: lo = mid + 1              # discard mid
return lo

# Minimum in Rotated Sorted Array
lo, hi = 0, len(nums) - 1
while lo < hi:
    mid = (lo + hi) // 2
    if nums[mid] > nums[hi]: lo = mid + 1
    else: hi = mid
return nums[lo]`,
        cs: `// Leftmost true: F F F T T T -> first T
int lo = minPossible, hi = maxPossible;
while (lo < hi) {
    int mid = lo + (hi - lo) / 2;
    if (Feasible(mid)) hi = mid;    // keep mid
    else lo = mid + 1;              // discard mid
}
return lo;

// Minimum in Rotated Sorted Array
int l = 0, r = nums.Length - 1;
while (l < r) {
    int m = l + (r - l) / 2;
    if (nums[m] > nums[r]) l = m + 1;
    else r = m;
}
return nums[l];`
      }
    ],
    bigo: ["Array search O(log n)", "On answer O(log(range) × cost(feasible))", "Space O(1)"],
    pitfalls: [
      ["Mixing lo <= hi with hi = mid", "Causes an infinite loop when lo == hi. Stick strictly to lo < hi with hi = mid."],
      ["Comparing against nums[lo] in rotated arrays", "Comparing nums[mid] vs nums[hi] handles already-sorted segments without extra branches."]
    ],
    probs: [
      { id: 704, t: "Binary Search", s: "binary-search", d: "e", tgt: 3, core: false, why: "Exact-match baseline." },
      { id: 35, t: "Search Insert Position", s: "search-insert-position", d: "e", tgt: 4, core: true, why: "Leftmost-true with hi = len(nums)." },
      { id: 74, t: "Search a 2D Matrix", s: "search-a-2d-matrix", d: "m", tgt: 6, core: false, why: "Flatten index: r = mid // cols, c = mid % cols." },
      { id: 153, t: "Find Minimum in Rotated Sorted Array", s: "find-minimum-in-rotated-sorted-array", d: "m", tgt: 7, core: true, why: "Compare mid vs hi." },
      { id: 33, t: "Search in Rotated Sorted Array", s: "search-in-rotated-sorted-array", d: "m", tgt: 9, core: true, why: "Identify sorted half, check if target lies inside." },
      { id: 34, t: "Find First and Last Position", s: "find-first-and-last-position-of-element-in-sorted-array", d: "m", tgt: 8, core: true, why: "Two leftmost-true searches." },
      { id: 875, t: "Koko Eating Bananas", s: "koko-eating-bananas", d: "m", tgt: 8, core: true, why: "First binary-search-on-answer unlock." },
      { id: 1011, t: "Capacity To Ship Packages Within D Days", s: "capacity-to-ship-packages-within-d-days", d: "m", tgt: 8, core: true, why: "Confirms answer-search transfer." },
      { id: 410, t: "Split Array Largest Sum", s: "split-array-largest-sum", d: "h", tgt: 15, core: false, why: "Same engine as Ship Packages." },
      { id: 4, t: "Median of Two Sorted Arrays", s: "median-of-two-sorted-arrays", d: "h", tgt: 25, core: false, why: "Partition search on shorter array." }
    ],
    gate: [
      "I use ONE leftmost-true template without re-deriving lo/hi updates",
      "I solved Koko Eating Bananas and Ship Packages cleanly under 9 minutes",
      "I solved Search in Rotated Sorted Array without off-by-one bugs"
    ]
  },
  {
    id: "stack", n: 6, fam: 2, weakOrder: 14,
    name: "Stack & Monotonic Stack",
    gloss: "Plain stacks track nested context; monotonic stacks resolve 'next greater/smaller' spans in O(n).",
    bfToOpt: "Finding the next warmer day or largest rectangle for every index takes O(n²). A monotonic stack pushes and pops each index at most once — when an incoming bar pops an index, we immediately know its boundary → O(n).",
    model: "For monotonic stacks decide 2 things up front: (1) increasing or decreasing? (2) store INDICES whenever you need distances/widths. Append a sentinel (0 for histograms) to flush remaining items.",
    seniorSay: "Before coding: \"Each element enters and leaves the monotonic stack at most once, so even with the inner while loop, total time is amortised O(n). I'll store indices so widths are O(1).\"",
    followUp: "How does Maximal Rectangle (85) compose on top of Largest Rectangle in Histogram (84)? (Treat each matrix row as accumulated column heights and run histogram per row.)",
    cues: ["Brackets, nesting, expression evaluation, undo", "\"Next greater\", \"next smaller\", \"days until warmer\"", "Largest rectangle or span bounded by taller/shorter neighbours"],
    no: ["Fixed sliding window max → Monotonic Deque", "Global Kth largest → Heap"],
    templates: [
      {
        label: "Next Greater (Indices) & Largest Rectangle in Histogram",
        py: `# Daily Temperatures (decreasing stack of indices)
res = [0] * len(temps)
st = []
for i, t in enumerate(temps):
    while st and temps[st[-1]] < t:
        j = st.pop()
        res[j] = i - j
    st.append(i)

# Largest Rectangle in Histogram (increasing stack + sentinel 0)
st, best = [], 0
for i, h in enumerate(heights + [0]):
    start = i
    while st and st[-1][1] > h:
        idx, ht = st.pop()
        best = max(best, ht * (i - idx))
        start = idx                     # bar extends left over popped bar
    st.append((start, h))`,
        cs: `// Daily Temperatures (decreasing stack of indices)
var res = new int[temps.Length];
var st = new Stack<int>();
for (int i = 0; i < temps.Length; i++) {
    while (st.Count > 0 && temps[st.Peek()] < temps[i]) {
        int j = st.Pop();
        res[j] = i - j;
    }
    st.Push(i);
}

// Largest Rectangle in Histogram (increasing stack + sentinel 0)
var hst = new Stack<(int idx, int ht)>();
int best = 0;
for (int i = 0; i <= heights.Length; i++) {
    int h = i == heights.Length ? 0 : heights[i], start = i;
    while (hst.Count > 0 && hst.Peek().ht > h) {
        var (idx, ht) = hst.Pop();
        best = Math.Max(best, ht * (i - idx));
        start = idx;
    }
    hst.Push((start, h));
}`
      }
    ],
    bigo: ["Push/pop O(1)", "Monotonic pass O(n) amortised", "Space O(n)"],
    pitfalls: [
      ["Forgetting the sentinel flush", "Items left on the stack at loop end never popped. Append 0 (or drain after the loop)."],
      ["Python integer division in RPN", "In Evaluate RPN, use int(a / b) to truncate toward zero instead of a // b which floors negative results."]
    ],
    probs: [
      { id: 20, t: "Valid Parentheses", s: "valid-parentheses", d: "e", tgt: 4, core: true, why: "Nesting reflex." },
      { id: 155, t: "Min Stack", s: "min-stack", d: "m", tgt: 6, core: true, why: "Store (val, curMin) pair per frame." },
      { id: 150, t: "Evaluate Reverse Polish Notation", s: "evaluate-reverse-polish-notation", d: "m", tgt: 6, core: false, why: "Expression evaluation + int(a/b) truncation." },
      { id: 739, t: "Daily Temperatures", s: "daily-temperatures", d: "m", tgt: 7, core: true, why: "Canonical monotonic stack template." },
      { id: 853, t: "Car Fleet", s: "car-fleet", d: "m", tgt: 10, core: false, why: "Sort by position + stack of arrival times." },
      { id: 402, t: "Remove K Digits", s: "remove-k-digits", d: "m", tgt: 11, core: false, why: "Greedy + monotonic stack + leading zeros." },
      { id: 84, t: "Largest Rectangle in Histogram", s: "largest-rectangle-in-histogram", d: "h", tgt: 18, core: true, why: "Flagship monotonic stack hard." }
    ],
    gate: [
      "I wrote Daily Temperatures from memory in under 6 minutes",
      "I can explain why Largest Rectangle extends `start = idx` leftward on pop",
      "I remember to use a sentinel or post-loop drain"
    ]
  },
  {
    id: "intervals", n: 7, fam: 2, weakOrder: 15,
    name: "Intervals",
    gloss: "Sorting does 80% of the work. Choose sort-by-start, sort-by-end, or sweep line based on the goal.",
    bfToOpt: "Comparing every pair of intervals is O(n²). Sorting in O(n log n) makes overlaps adjacent so a single O(n) sweep resolves merging, selection, or concurrency.",
    model: "Sort by START to merge/insert. Sort by END to maximize non-overlapping intervals (earliest end leaves the most room). Split into (start, +1) & (end, -1) events for max concurrent rooms.",
    seniorSay: "Before coding: \"First let me clarify if touching intervals like [1,2] and [2,3] count as overlapping. Sorting by [start/end] takes O(n log n) and lets us sweep in O(n).\"",
    followUp: "How would you handle dynamic interval insertions/queries at scale? (Balanced BST / Interval Tree or Calendar TreeMap in O(log n).)",
    cues: ["List of [start, end] pairs", "Merge, insert, or remove overlaps", "Minimum meeting rooms / servers / platforms"],
    no: ["Index ranges over a numeric array to sum → Prefix Sums"],
    templates: [
      {
        label: "Merge (by Start), Non-Overlapping (by End) & Sweep Line",
        py: `# Merge overlapping (sort by START)
intervals.sort(key=lambda x: x[0])
out = [intervals[0]]
for s, e in intervals[1:]:
    if s <= out[-1][1]: out[-1][1] = max(out[-1][1], e)
    else: out.append([s, e])

# Max concurrency / Meeting Rooms II (sweep line: -1 sorts before +1 on ties!)
events = []
for s, e in intervals:
    events.append((s, 1)); events.append((e, -1))
events.sort()
cur = best = 0
for _, delta in events:
    cur += delta; best = max(best, cur)`,
        cs: `// Merge overlapping (sort by START)
Array.Sort(intervals, (a, b) => a[0].CompareTo(b[0]));
var outList = new List<int[]> { intervals[0] };
for (int i = 1; i < intervals.Length; i++) {
    int s = intervals[i][0], e = intervals[i][1];
    if (s <= outList[^1][1]) outList[^1][1] = Math.Max(outList[^1][1], e);
    else outList.Add(new[] { s, e });
}

// Max concurrency / Meeting Rooms II (sweep line: -1 before +1 on ties)
var events = new List<(int t, int d)>();
foreach (var iv in intervals) { events.Add((iv[0], 1)); events.Add((iv[1], -1)); }
events.Sort();
int cur = 0, best = 0;
foreach (var (_, d) in events) { cur += d; best = Math.Max(best, cur); }`
      }
    ],
    bigo: ["Sort O(n log n)", "Sweep O(n)", "Space O(n)"],
    pitfalls: [
      ["Assigning out[-1][1] = e instead of max()", "Fails when a shorter interval is nested inside a wider one, e.g. [1,10] and [2,5]."],
      ["Sorting by start for Non-Overlapping Intervals", "Wrong! A long early interval [1,100] blocks many short ones. Always sort by END."]
    ],
    probs: [
      { id: 252, t: "Meeting Rooms", s: "meeting-rooms", d: "e", tgt: 4, core: false, why: "Sort by start, check adjacent." },
      { id: 56, t: "Merge Intervals", s: "merge-intervals", d: "m", tgt: 6, core: true, why: "Top-5 most asked senior problem." },
      { id: 57, t: "Insert Interval", s: "insert-interval", d: "m", tgt: 8, core: true, why: "3 clean phases: before, merging, after." },
      { id: 435, t: "Non-overlapping Intervals", s: "non-overlapping-intervals", d: "m", tgt: 8, core: true, why: "Sort by END — classic greedy proof." },
      { id: 253, t: "Meeting Rooms II", s: "meeting-rooms-ii", d: "m", tgt: 8, core: true, why: "Sweep line or min-heap of end times." },
      { id: 986, t: "Interval List Intersections", s: "interval-list-intersections", d: "m", tgt: 9, core: false, why: "Two-pointer lockstep sweep." }
    ],
    gate: [
      "I always clarify inclusive vs half-open touching intervals up front",
      "I know immediately when to sort by start vs end vs sweep line",
      "I solved Merge Intervals and Meeting Rooms II cold under 8 minutes"
    ]
  },
  {
    id: "greedy", n: 8, fam: 2, weakOrder: 16,
    name: "Greedy",
    gloss: "Locally optimal choices that stay globally optimal — only trust it after trying to break it.",
    bfToOpt: "DP explores every choice in O(n²) or O(n·k). When an exchange argument proves a single locally best choice can always be swapped into an optimal solution, we drop to O(n) or O(n log n) with O(1) space.",
    model: "Before coding greedy, spend 30 seconds searching for a counterexample (like Coin Change [1,3,4] for 6). If you can't break it and can state the exchange invariant (Kadane, reachability, earliest finish), proceed.",
    seniorSay: "Before coding: \"A greedy choice works here because [exchange argument — e.g. a negative prefix can never help a future subarray]. Let me double-check an adversarial case before coding.\"",
    followUp: "When does greedy fail on Coin Change, and how do you prove whether a problem needs DP instead?",
    cues: ["Max subarray sum (Kadane)", "Reachability / min jumps / coverage", "Scheduling / refueling with a max-heap of passed options"],
    no: ["Choices interact globally (0/1 Knapsack, arbitrary Coin Change) → DP"],
    templates: [
      {
        label: "Kadane's Max Subarray & Jump Game II (Implicit BFS)",
        py: `# Kadane's: init from nums[0], NOT 0 (handles all-negative arrays)
best = cur = nums[0]
for x in nums[1:]:
    cur = max(x, cur + x)
    best = max(best, cur)

# Jump Game II: minimum jumps via implicit level boundaries
jumps = cur_end = furthest = 0
for i in range(len(nums) - 1):
    furthest = max(furthest, i + nums[i])
    if i == cur_end:
        jumps += 1; cur_end = furthest`,
        cs: `// Kadane's: init from nums[0], NOT 0
int best = nums[0], cur = nums[0];
for (int i = 1; i < nums.Length; i++) {
    cur = Math.Max(nums[i], cur + nums[i]);
    best = Math.Max(best, cur);
}

// Jump Game II: minimum jumps via implicit level boundaries
int jumps = 0, curEnd = 0, furthest = 0;
for (int i = 0; i < nums.Length - 1; i++) {
    furthest = Math.Max(furthest, i + nums[i]);
    if (i == curEnd) { jumps++; curEnd = furthest; }
}`
      }
    ],
    bigo: ["Single scan O(n)", "With sort/heap O(n log n)", "Space O(1) typically"],
    pitfalls: [
      ["Kadane initialised to 0", "Returns 0 instead of -1 on [-3, -1, -5]. Always init from nums[0]."],
      ["Gas Station single-half proof", "Need BOTH: total gas >= total cost guarantees a solution exists, AND resetting start after any negative tank finds the unique valid start."]
    ],
    probs: [
      { id: 53, t: "Maximum Subarray", s: "maximum-subarray", d: "m", tgt: 5, core: true, why: "Kadane's algorithm. Muscle memory." },
      { id: 55, t: "Jump Game", s: "jump-game", d: "m", tgt: 5, core: true, why: "Reachability sweep." },
      { id: 45, t: "Jump Game II", s: "jump-game-ii", d: "m", tgt: 8, core: true, why: "Implicit BFS levels without a queue." },
      { id: 763, t: "Partition Labels", s: "partition-labels", d: "m", tgt: 8, core: false, why: "Last-occurrence map + greedy cut." },
      { id: 134, t: "Gas Station", s: "gas-station", d: "m", tgt: 9, core: true, why: "Two-part invariant proof." },
      { id: 846, t: "Hand of Straights", s: "hand-of-straights", d: "m", tgt: 10, core: false, why: "Always build groups starting from smallest remaining card." },
      { id: 871, t: "Minimum Number of Refueling Stops", s: "minimum-number-of-refueling-stops", d: "h", tgt: 16, core: false, why: "Greedy + max-heap of passed fuel stations." }
    ],
    gate: [
      "I always test an adversarial case before committing to greedy over DP",
      "I solved Maximum Subarray, Jump Game II, and Gas Station cleanly"
    ]
  },

  /* ===================== FAMILY 3: STRUCTURES & DESIGN ===================== */
  {
    id: "linked", n: 9, fam: 3, weakOrder: 17,
    name: "Linked Lists",
    gloss: "Standardise pointer surgery: dummy head, prev/cur/nxt naming, and fast/slow tortoise & hare.",
    bfToOpt: "Copying nodes to an array uses O(n) space. In-place pointer rewiring and fast/slow pointers achieve O(1) space in a single pass.",
    model: "Three rules eliminate 90% of bugs: (1) use a dummy head whenever head can change, (2) always save nxt = cur.next BEFORE overwriting cur.next, (3) draw 3 nodes before writing the loop.",
    seniorSay: "Before coding: \"I'll use a dummy sentinel node so head removal/insertion shares the exact same code path as interior nodes — O(n) time, O(1) space.\"",
    followUp: "Why does Floyd's algorithm guarantee that starting a second pointer at head meets the cycle pointer right at the cycle entry? (Algebraic distance: a = c + k·L.)",
    cues: ["Reverse, reorder, rotate, or merge nodes in place", "Middle node or Nth from end in one pass", "Cycle detection or Find Duplicate Number in O(1) space"],
    no: ["Need random index access → Array"],
    templates: [
      {
        label: "In-place Reverse & Floyd's Cycle Entry",
        py: `# Iterative Reverse
prev, cur = None, head
while cur:
    nxt = cur.next              # save BEFORE rewiring
    cur.next = prev
    prev, cur = cur, nxt
return prev

# Floyd's Cycle Start (also solves #287 Find Duplicate Number)
slow = fast = head
while True:
    slow, fast = slow.next, fast.next.next
    if slow == fast: break
slow2 = head
while slow2 != slow:
    slow, slow2 = slow.next, slow2.next
return slow`,
        cs: `// Iterative Reverse
ListNode prev = null, cur = head;
while (cur != null) {
    var nxt = cur.next;         // save BEFORE rewiring
    cur.next = prev;
    prev = cur; cur = nxt;
}
return prev;

// Floyd's Cycle Start
ListNode slow = head, fast = head;
do { slow = slow.next; fast = fast.next.next; } while (slow != fast);
ListNode slow2 = head;
while (slow2 != slow) { slow = slow.next; slow2 = slow2.next; }
return slow;`
      }
    ],
    bigo: ["Traverse/Reverse O(n), O(1) space", "Merge k Lists O(n log k)"],
    pitfalls: [
      ["while fast and fast.next order", "Check fast first, then fast.next. Missing either crashes on even or odd list lengths."],
      ["Skipping dummy head on Remove Nth From End", "Removing the head itself (n == length) breaks without a dummy."]
    ],
    probs: [
      { id: 141, t: "Linked List Cycle", s: "linked-list-cycle", d: "e", tgt: 4, core: true, why: "Fast/slow baseline." },
      { id: 876, t: "Middle of the Linked List", s: "middle-of-the-linked-list", d: "e", tgt: 3, core: false, why: "Know which middle fast/slow returns on even lengths." },
      { id: 19, t: "Remove Nth Node From End of List", s: "remove-nth-node-from-end-of-list", d: "m", tgt: 6, core: true, why: "Fixed gap + dummy head." },
      { id: 143, t: "Reorder List", s: "reorder-list", d: "m", tgt: 9, core: true, why: "Composition: middle + reverse second half + interleave." },
      { id: 2, t: "Add Two Numbers", s: "add-two-numbers", d: "m", tgt: 7, core: false, why: "Carry propagation + trailing carry." },
      { id: 138, t: "Copy List with Random Pointer", s: "copy-list-with-random-pointer", d: "m", tgt: 10, core: true, why: "old→new hash map (or O(1) interleave)." },
      { id: 287, t: "Find the Duplicate Number", s: "find-the-duplicate-number", d: "m", tgt: 10, core: false, why: "Implicit linked list → Floyd's cycle start." },
      { id: 23, t: "Merge k Sorted Lists", s: "merge-k-sorted-lists", d: "h", tgt: 14, core: true, why: "Min-heap of k heads (O(N log k)) or divide-and-conquer." },
      { id: 25, t: "Reverse Nodes in k-Group", s: "reverse-nodes-in-k-group", d: "h", tgt: 22, core: false, why: "Pointer-discipline mastery check." }
    ],
    gate: [
      "I always draw 3 nodes and use a dummy head when head can change",
      "I solved Reorder List and Merge k Sorted Lists cleanly without null-pointer bugs"
    ]
  },
  {
    id: "heap", n: 10, fam: 3, weakOrder: 18,
    name: "Heap / Priority Queue",
    gloss: "Repeatedly access the extreme element in O(log n) while items arrive dynamically.",
    bfToOpt: "Re-sorting on every insertion costs O(n² log n). A binary heap maintains the min/max in O(log n) push/pop and O(1) peek, giving O(n log k) for Top K and O(log n) per stream median update.",
    model: "Two killer idioms: (1) Bounded min-heap of size K holds the K LARGEST elements (evict smallest when len > k). (2) Two heaps (max-heap low, min-heap high) keep the running median at the boundary.",
    seniorSay: "Before coding: \"Since K ≪ N (or elements arrive as a stream), a bounded min-heap of size K gives O(n log k) time and O(k) space — better than full O(n log n) sorting.\"",
    followUp: "In Find Median from Data Stream, what if 99% of numbers are in [0, 100]? (Use a 101-bucket frequency array for O(1) add and O(100) median.)",
    cues: ["Top K, Kth largest/smallest in a stream", "Running median", "Priority / deadline scheduling, merging k sorted streams"],
    no: ["Static array needed fully sorted → Sort", "Fixed sliding window max → Monotonic Deque"],
    templates: [
      {
        label: "Bounded Top-K & Two-Heap Running Median",
        py: `import heapq

# Kth Largest: min-heap of size k
h = []
for x in nums:
    heapq.heappush(h, x)
    if len(h) > k: heapq.heappop(h)
kth_largest = h[0]

# Two Heaps Running Median (lo = negated max-heap, hi = min-heap)
lo, hi = [], []
def add_num(x):
    heapq.heappush(lo, -x)
    heapq.heappush(hi, -heapq.heappop(lo))   # funnel to preserve lo <= hi
    if len(hi) > len(lo):
        heapq.heappush(lo, -heapq.heappop(hi))
def median():
    return -lo[0] if len(lo) > len(hi) else (-lo[0] + hi[0]) / 2`,
        cs: `// Kth Largest: min-heap of size k (.NET 6+ PriorityQueue)
var pq = new PriorityQueue<int, int>();
foreach (int x in nums) {
    pq.Enqueue(x, x);
    if (pq.Count > k) pq.Dequeue();
}
int kthLargest = pq.Peek();

// Two Heaps Running Median (lo = max-heap via -x priority, hi = min-heap)
var lo = new PriorityQueue<int, int>();
var hi = new PriorityQueue<int, int>();
void AddNum(int x) {
    lo.Enqueue(x, -x);
    int moved = lo.Dequeue(); hi.Enqueue(moved, moved);
    if (hi.Count > lo.Count) { int m = hi.Dequeue(); lo.Enqueue(m, -m); }
}
double Median() => lo.Count > hi.Count ? lo.Peek() : (lo.Peek() + hi.Peek()) / 2.0;`
      }
    ],
    bigo: ["Push/Pop O(log n)", "Peek O(1)", "Heapify O(n)", "Top K O(n log k)"],
    pitfalls: [
      ["Heap direction for K largest", "Use a MIN-heap (evict smallest) to keep K largest. Say it out loud so you don't flip it."],
      ["Python tuple tie-breaker crash", "heappush(h, (cost, node)) crashes if costs tie and node isn't comparable. Use (cost, tie_id, node)."]
    ],
    probs: [
      { id: 703, t: "Kth Largest Element in a Stream", s: "kth-largest-element-in-a-stream", d: "e", tgt: 5, core: true, why: "Purest bounded-heap drill." },
      { id: 1046, t: "Last Stone Weight", s: "last-stone-weight", d: "e", tgt: 5, core: false, why: "Max-heap by negation in Python." },
      { id: 973, t: "K Closest Points to Origin", s: "k-closest-points-to-origin", d: "m", tgt: 7, core: true, why: "Bounded max-heap of size k (or quickselect)." },
      { id: 215, t: "Kth Largest Element in an Array", s: "kth-largest-element-in-an-array", d: "m", tgt: 8, core: true, why: "Know both O(n log k) heap and O(n) avg quickselect." },
      { id: 621, t: "Task Scheduler", s: "task-scheduler", d: "m", tgt: 11, core: true, why: "Max-heap + cooldown queue (and O(n) math formula)." },
      { id: 767, t: "Reorganize String", s: "reorganize-string", d: "m", tgt: 10, core: false, why: "Greedy most-frequent placement with heap." },
      { id: 295, t: "Find Median from Data Stream", s: "find-median-from-data-stream", d: "h", tgt: 13, core: true, why: "Classic senior two-heap problem." }
    ],
    gate: [
      "I wrote Python heapq max-heap negation and C# PriorityQueue without hesitation",
      "I solved Find Median from Data Stream cold with the funnel-rebalance invariant"
    ]
  }
];
