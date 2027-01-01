import { demoData } from '../../data/seed';
import { findPRs } from '../records';

describe('personal records', () => {
  it('flags only exercises where a set beats the best on record', () => {
    const history = demoData('2027-01-13').workouts;
    const squatBest = Math.max(...history.flatMap((w) => w.exercises.filter((e) => e.name === 'Squat').flatMap((e) => e.sets.map((s) => s.weightLb))));
    const prs = findPRs(
      [
        { name: 'Squat', sets: [{ weightLb: squatBest + 10, reps: 3 }] },
        { name: 'Leg Curl', sets: [{ weightLb: 10, reps: 10 }] },
        { name: 'Brand New Lift', sets: [{ weightLb: 500, reps: 1 }] },
      ],
      history,
    );
    expect(prs).toEqual(['Squat']);
  });
});
