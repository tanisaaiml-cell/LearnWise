# LearnWise V7 | Mentor demo
Prepared for Tanisa Das

## Run on Windows
1. Extract the entire ZIP. Install Node.js 22 or newer if needed.
2. Double-click START-WINDOWS.bat, or open a terminal in this folder and run node start.mjs. No npm install is required.
3. Open http://127.0.0.1:4173/#studio/guide in Chrome or Edge. Keep the terminal open. Press Ctrl+C to stop.

## Two-minute walkthrough
Choose Trees in data structures, select Start lesson and complete the quiz. Select View & download, then Download report to save the standalone HTML file. Open it in your browser and print to PDF if desired. Add revision to the planner. Under Plan a goal, enter Binary search trees, choose 30 minutes and create a plan. Check the three time allocations. Click Add to planner once, then View planner. Open Personal tutor, ask about trees, open the Trees lesson and finish a quiz. Visit Exam & revision to see feedback. Use Study team to schedule a follow-up.

## What runs without accounts
The local rules demo works without credentials. It uses fixed practice templates and library retrieval. The mode label shows the source. Browser storage retains changes on this machine. Use a separate browser profile for each student. No real student data is included. The hosted site's original D1 backup is unavailable in the local demo.

## Optional live generation
For a quick individual test, open Personal tutor, Answer settings, Gemini and enter your own Gemini API key. It remains in tab memory and is forwarded through the local server when requesting answers. Return to Study agent to generate a topic-specific plan. AI requests may incur charges. Never send a key in the submission. For the Supabase-hosted agent and accounts, see SUPABASE.md.

## Architecture
dist/ contains the web app, illustration assets and local study logic. worker/ contains the original hosted backup and temporary Gemini gateway. supabase/ contains the PostgreSQL migration and authenticated Edge Function. scripts/ contains the build and tests. Run npm test to run the automated suite. External services are simulated in tests. Live Supabase, model access and billing require separate configuration.
