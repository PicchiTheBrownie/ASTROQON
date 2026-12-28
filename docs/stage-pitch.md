# Stage pitch, 3 minutes (5-6 speakers)
1. 0:00 Problem and user
2. 0:25 Overview screen
3. 0:55 Common case: inputs
4. 1:30 Decision logic and recommendation
5. 2:10 Simulation and design choices
6. 2:35 Limits and AI disclosure (with 5 speakers, speaker 5 takes this)

## Q&A practice
- Why not decide from miss distance? It ignores how uncertain the position is (±650 m) and the geometry. Pc accounts for these.
- Why 1e-4? A commonly used action level and our assumption; it can be changed in Settings.
- Why wait for radar? Better tracking can change Pc, but only if it arrives before the upload deadline.
- Did AI write the code? Yes, say so, and explain `js/core/decision.js` yourselves.
