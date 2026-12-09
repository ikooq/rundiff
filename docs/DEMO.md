# RunDiff demonstration

This is a two-minute walkthrough using only the synthetic data bundled with the app. It works after the page loads, even without GitHub API access.

1. Choose **Open example investigation**. The comparison shows a baseline elapsed time of **4:08** and a candidate elapsed time of **8:00**. They start at zero on the same ruler; short jobs overlap the longer test job.
2. In **Run replay**, choose **Jump to baseline finish**. Read the selected moment: the baseline is finished while the candidate is still running **Run tests**. Move the slider earlier to see **Install dependencies**, then forward to the candidate finish.
3. Open the test job below the timeline. Its steps give measured changes: **Install dependencies** grew from 42 seconds to 2:26 (+1:44), and **Run tests** grew from 2:10 to 4:21 (+2:11). The total elapsed change is **+3:52**. These are observations, not an explanation of why they happened.
4. Copy the Markdown summary as a PR/issue handoff, or export the standalone HTML report. RunDiff does not post anything automatically.

For a live extension, compare two public GitHub Actions run URLs. That path uses anonymous GitHub REST requests and can be limited by the shared IP's quota. The synthetic walkthrough is the dependable presentation path.
