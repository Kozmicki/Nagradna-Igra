# Nagradna Igra

A MERN stack application for predicting football match scores.

## Setup

1. Ensure MongoDB is running locally on default port (27017).

2. Backend:
   - cd backend
   - npm install
   - npm run dev

3. Frontend:
   - cd frontend
   - npm install
   - npm run dev

4. Open http://localhost:5173 in browser.

## Usage

- Start from welcome page.
- Enter email.
- View today's matches.
- Predict scores for each match one by one.
- Submit predictions.

## API

- GET /api/matches/today: Get today's matches
- POST /api/matches: Add a match (admin)
- POST /api/users/predict: Submit prediction

## Troubleshooting

- Ensure MongoDB is running.
- Check console for errors.
- Backend on port 5000, frontend on 5173.