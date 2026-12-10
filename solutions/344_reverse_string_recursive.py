class Solution:
    def reverseString(self, s: list[str]) -> None:

        """
        Do not return anything, modify s in-place instead.
        """
        # create an helper function that that the index
        # base case => if l is equal or larger than r return
        #   if (l >= r ) return
        # smaller => swap first and last and call the helper function with the l + 1 and r - 1
        # one step => return None
        # Example
        # ['n', 'i', 'r', 'a', 'j', 'a', 'n] -> ['n', 'a', 'j', 'a', 'r', 'i', 'n']

        def reverseStringHelper(li : int, ri: int) -> None:
            if li >= ri:
                return

            s[li], s[ri] = s[ri], s[li]
            reverseStringHelper(li + 1, ri - 1)

        reverseStringHelper(0, len(s) - 1)

test1 = ['n', 'i', 'r', 'a', 'j', 'a', 'n']
s = Solution()
s.reverseString(test1)
print(test1)

# TC = O(n) => because we iterate through all n values
# SP = O(n) => beccause of the size of the stack n/2
