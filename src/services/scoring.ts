/**
 * Scoring Utility for SlidesBuzz
 * Optimized for dynamic point distribution based on correctness and response speed.
 */

export interface Response {
  userId: string;
  isCorrect: boolean;
  responseTime: number; // in milliseconds
}

export interface UserPoints {
  userId: string;
  points: number;
}

/**
 * Calculates points for a set of responses based on the Kahoot-style dynamic scoring system.
 * 
 * Formula:
 * points = maxPoints - ((time - fastest) / (slowest - fastest)) * (maxPoints - minPoints)
 * 
 * @param responses - Array of user responses with correctness and timing
 * @param minPoints - Base points for the slowest correct answer (default: 100)
 * @param maxPoints - Maximum points for the fastest correct answer (default: 250)
 * @returns Array of user IDs and their calculated points
 */
export function calculateDynamicScores(
  responses: Response[],
  minPoints: number = 100,
  maxPoints: number = 250
): UserPoints[] {
  // 1. Filter only correct answers
  const correctResponses = responses.filter((r) => r.isCorrect);

  if (correctResponses.length === 0) {
    return responses.map((r) => ({ userId: r.userId, points: 0 }));
  }

  // 2. Extract response times for correct answers
  const times = correctResponses.map((r) => r.responseTime);
  const fastest = Math.min(...times);
  const slowest = Math.max(...times);

  // 3. Calculate points for each response
  return responses.map((r) => {
    // Award 0 points for incorrect answers
    if (!r.isCorrect) {
      return { userId: r.userId, points: 0 };
    }

    let points: number;

    // Edge Case: Only one correct answer OR all correct answers have the same time
    if (correctResponses.length === 1 || slowest === fastest) {
      points = maxPoints;
    } else {
      // Apply smooth distribution formula
      // points = maxPoints - ((time - fastest) / (slowest - fastest)) * (maxPoints - minPoints)
      const timeFactor = (r.responseTime - fastest) / (slowest - fastest);
      points = maxPoints - timeFactor * (maxPoints - minPoints);
    }

    // Optional: Round to nearest integer and clamp values
    const finalPoints = Math.round(Math.max(minPoints, Math.min(maxPoints, points)));

    return { userId: r.userId, points: finalPoints };
  });
}
