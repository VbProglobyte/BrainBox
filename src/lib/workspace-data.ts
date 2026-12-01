import 'server-only'

import type { Assignment, Attempt, Cohort, Curriculum, User } from '@/payload-types'
import { getPayloadClient } from '@/lib/payload'

export type WorkspaceData = {
  users: User[]
  curricula: Curriculum[]
  cohorts: Cohort[]
  assignments: Assignment[]
  attempts: Attempt[]
}

export async function seedDemoWorkspaceIfEmpty() {
  const payload = await getPayloadClient()
  const existing = await payload.count({ collection: 'cohorts', overrideAccess: true })
  if (existing.totalDocs > 0) return

  const ensureUser = async (email: string, data: any, role: 'trainer' | 'trainee') => {
    const found = await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1, overrideAccess: true })
    const doc = found.docs.at(0) ?? await payload.create({ collection: 'users', overrideAccess: true, data: { ...data, email } })
    return payload.update({ collection: 'users', id: doc.id, overrideAccess: true, data: { role, status: 'active' } })
  }

  const trainer1 = await ensureUser('trainer@demo.com', { name: 'Demo Trainer', password: 'password123', avatar: 'owl', statusMessage: 'Leading Spring cohorts' }, 'trainer')
  const trainee1 = await ensureUser('trainee@demo.com', { name: 'Demo Trainee', password: 'password123', avatar: 'panda', statusMessage: 'Excited to level up!' }, 'trainee')
  const trainer2 = await ensureUser('samira@demo.com', { name: 'Samira Patel', password: 'password123', avatar: 'tiger', statusMessage: 'UX Systems Mentor' }, 'trainer')
  const trainee2 = await ensureUser('marcus@demo.com', { name: 'Marcus Vance', password: 'password123', avatar: 'fox', statusMessage: 'Working through design tokens' }, 'trainee')
  const trainee3 = await ensureUser('elena@demo.com', { name: 'Elena Rostova', password: 'password123', avatar: 'koala', statusMessage: 'Finished onboarding quiz!' }, 'trainee')
  const trainee4 = await ensureUser('devon@demo.com', { name: 'Devon Brooks', password: 'password123', avatar: 'frog', statusMessage: 'Getting started this week' }, 'trainee')

  const create = (collection: any, data: any) =>
    payload.create({ collection, overrideAccess: true, data })

  const cohortAlpha = await create('cohorts', { name: 'Spring Product Design 2026', code: 'SPD-26', description: 'Core product design workflows & design systems.', status: 'active', trainers: [trainer1.id, trainer2.id] })
  const cohortBeta = await create('cohorts', { name: 'UX Research & Discovery', code: 'UXR-101', description: 'User interviewing & accessibility audits.', status: 'active', trainers: [trainer2.id] })

  await Promise.all([
    payload.update({ collection: 'users', id: trainee1.id, overrideAccess: true, data: { cohort: cohortAlpha.id } }),
    payload.update({ collection: 'users', id: trainee2.id, overrideAccess: true, data: { cohort: cohortAlpha.id } }),
    payload.update({ collection: 'users', id: trainee3.id, overrideAccess: true, data: { cohort: cohortBeta.id } }),
    payload.update({ collection: 'users', id: trainee4.id, overrideAccess: true, data: { cohort: cohortBeta.id } }),
  ])

  const c1 = await create('curricula', {
    title: 'Design System & Handoff Essentials',
    summary: 'Master component variants, auto-layout rules, and developer handoff specs.',
    category: 'product',
    difficulty: 'starter',
    status: 'active',
    estimatedMinutes: 10,
    cohorts: [cohortAlpha.id, cohortBeta.id],
    createdBy: trainer1.id,
    modules: [{
      title: 'Tokens & Component Architecture',
      intro: 'How semantic tokens keep multi-brand UI scalable.',
      questions: [
        {
          prompt: 'Why use semantic tokens instead of raw hex values?',
          answers: [
            { text: 'They enable theme switching and consistent updates', isCorrect: true },
            { text: 'They remove CSS variables', isCorrect: false },
          ],
          correctFeedback: 'Spot on!',
          wrongFeedback: 'Think about dark mode and rebranding at scale.',
        },
        {
          prompt: 'What is the main benefit of strict component properties?',
          answers: [
            { text: 'It reduces variant bloat and mirrors React props', isCorrect: true },
            { text: 'It writes backend API routes', isCorrect: false },
          ],
          correctFeedback: 'Clean props make dev handoff seamless.',
          wrongFeedback: 'Component properties simplify variants.',
        },
      ],
    }],
  })

  const c2 = await create('curricula', {
    title: 'Accessibility & Contrast Checkpoints',
    summary: 'Ensure every screen meets WCAG AA contrast and screen-reader standards.',
    category: 'compliance',
    difficulty: 'skilled',
    status: 'active',
    estimatedMinutes: 12,
    cohorts: [cohortAlpha.id, cohortBeta.id],
    createdBy: trainer2.id,
    modules: [{
      title: 'Visual Contrast & Hierarchy',
      intro: 'Color alone should never be the only visual cue.',
      questions: [{
        prompt: 'What is the minimum WCAG AA contrast ratio for normal body text?',
        answers: [
          { text: '4.5:1', isCorrect: true },
          { text: '2.0:1', isCorrect: false },
        ],
        correctFeedback: 'Nailed it!',
        wrongFeedback: 'Normal text requires 4.5:1.',
      }],
    }],
  })

  const dueDate = new Date(Date.now() + 7 * 86400000).toISOString()
  await Promise.all([
    create('assignments', { title: 'Week 1: Design Systems', trainee: trainee1.id, curriculum: c1.id, dueDate, status: 'in-progress', progress: 50, bestScore: 50 }),
    create('assignments', { title: 'Week 2: Accessibility', trainee: trainee1.id, curriculum: c2.id, dueDate, status: 'assigned', progress: 0 }),
    create('assignments', { title: 'Week 1: Design Systems', trainee: trainee2.id, curriculum: c1.id, dueDate, status: 'completed', progress: 100, bestScore: 100 }),
    create('assignments', { title: 'Week 2: Accessibility', trainee: trainee3.id, curriculum: c2.id, dueDate, status: 'completed', progress: 100, bestScore: 100 }),
    create('assignments', { title: 'Week 1: Design Systems', trainee: trainee4.id, curriculum: c1.id, dueDate, status: 'assigned', progress: 0 }),
  ])

  const q1 = c1.modules?.at(0)?.questions?.at(0)
  const q2 = c1.modules?.at(0)?.questions?.at(1)
  const q3 = c2.modules?.at(0)?.questions?.at(0)

  if (q1?.id && q1.answers?.at(0)?.id && q2?.id && q2.answers?.at(0)?.id && q2.answers?.at(1)?.id) {
    await Promise.all([
      create('attempts', { trainee: trainee1.id, curriculum: c1.id, selectedAnswers: [{ questionId: q1.id, answerId: q1.answers.at(0)!.id }, { questionId: q2.id, answerId: q2.answers.at(1)!.id }], correctCount: 1, totalQuestions: 2, score: 50, reaction: 'Good momentum' }),
      create('attempts', { trainee: trainee2.id, curriculum: c1.id, selectedAnswers: [{ questionId: q1.id, answerId: q1.answers.at(0)!.id }, { questionId: q2.id, answerId: q2.answers.at(0)!.id }], correctCount: 2, totalQuestions: 2, score: 100, reaction: 'Brain on fire' }),
    ])
  }

  if (q3?.id && q3.answers?.at(0)?.id) {
    await create('attempts', { trainee: trainee3.id, curriculum: c2.id, selectedAnswers: [{ questionId: q3.id, answerId: q3.answers.at(0)!.id }], correctCount: 1, totalQuestions: 1, score: 100, reaction: 'Brain on fire' })
  }
}

export async function getWorkspaceData(user: User): Promise<WorkspaceData> {
  await seedDemoWorkspaceIfEmpty()
  const payload = await getPayloadClient()

  const [users, curricula, cohorts, assignments, attempts] = await Promise.all([
    user.role === 'trainer'
      ? payload.find({ collection: 'users', overrideAccess: false, user, depth: 1, limit: 100, sort: 'name' })
      : Promise.resolve({ docs: [user] }),
    payload.find({ collection: 'curricula', overrideAccess: false, user, depth: 1, limit: 100, sort: '-updatedAt' }),
    payload.find({ collection: 'cohorts', overrideAccess: false, user, depth: 1, limit: 100, sort: 'name' }),
    payload.find({ collection: 'assignments', overrideAccess: false, user, depth: 2, limit: 100, sort: 'dueDate' }),
    payload.find({ collection: 'attempts', overrideAccess: false, user, depth: 2, limit: 100, sort: '-createdAt' }),
  ])

  return {
    users: users.docs as User[],
    curricula: curricula.docs as Curriculum[],
    cohorts: cohorts.docs as Cohort[],
    assignments: assignments.docs as Assignment[],
    attempts: attempts.docs as Attempt[],
  }
}
