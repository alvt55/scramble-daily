# Daily Solve

## About

Daily Solve is a daily speedcubing challenge. Everyone gets the same scramble for the day, times their solve, and compares their result with other cubers. The goal is to keep daily competition simple while making it easier to learn from how others solve the same scramble.

## MVP Summary

- Show the daily 3x3 scramble, shared across users and based on the Pacific Time date.
- Time solves in the browser using the spacebar: hold to prepare, release to start, and press again to stop.
- Display times to hundredths of a second.
- Let users submit one solve for the daily scramble.
- Show submitted times in a leaderboard-style feed, ordered from fastest to slowest.
- Use anonymous Supabase authentication to associate solves with a user.

## Stack

- React, TypeScript, and Vite
- PostgreSQL and Supabase for data and authentication
- Vercel for MVP deployment

## Additional Steps

- Add solve reconstructions that users can share and compare.
- Support video submissions for solve verification.
- Add hCaptcha to help detect automated submissions.