'use server'

import type { Curriculum } from '@/payload-types'
import { appAuth } from '@/lib/app-auth'
import { getPayloadClient } from '@/lib/payload'

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string }

const messageFromError = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback

const text = (value: unknown, max: number) =>
  typeof value === 'string' ? value.trim().slice(0, max) : ''

export async function loginAction(formData: FormData): Promise<ActionResult> {
  const email = text(formData.get('email'), 160).toLowerCase()
  const password = text(formData.get('password'), 200)
  if (!email || !password) return { ok: false, error: 'Enter your email and password.' }

  try {
    await appAuth.login(email, password)
    return { ok: true }
  } catch (error) {
    return { ok: false, error: messageFromError(error, 'Those details did not work.') }
  }
}

export async function signupAction(formData: FormData): Promise<ActionResult> {
  const name = text(formData.get('name'), 80)
  const email = text(formData.get('email'), 160).toLowerCase()
  const password = text(formData.get('password'), 200)

  if (name.length < 2) return { ok: false, error: 'Tell us what to call you.' }
  if (!email.includes('@')) return { ok: false, error: 'Enter a valid email address.' }
  if (password.length < 8) return { ok: false, error: 'Use at least 8 characters.' }

  try {
    const payload = await getPayloadClient()
    await payload.create({
      collection: 'users',
      overrideAccess: false,
      draft: false,
      data: { name, email, password, role: 'trainee', status: 'active' },
    })
    await appAuth.login(email, password)
    return { ok: true }
  } catch (error) {
    return { ok: false, error: messageFromError(error, 'We could not create that account.') }
  }
}

export async function logoutAction(): Promise<ActionResult> {
  await appAuth.logout()
  return { ok: true }
}

type CurriculumInput = {
  title: string
  summary: string
  category: Curriculum['category']
  difficulty: Curriculum['difficulty']
  status: Curriculum['status']
  estimatedMinutes: number
  modules: Array<{
    title: string
    intro?: string
    questions: Array<{
      prompt: string
      answers: Array<{ text: string; isCorrect: boolean }>
      correctFeedback?: string
      wrongFeedback?: string
    }>
  }>
}

export async function createCurriculumAction(input: CurriculumInput): Promise<ActionResult> {
  const user = await appAuth.currentUser()
  if (!user || user.role !== 'trainer') return { ok: false, error: 'Trainer access required.' }

  const title = text(input.title, 120)
  const summary = text(input.summary, 400)
  const allowedCategories = ['onboarding', 'compliance', 'product', 'leadership', 'knowledge']
  const allowedDifficulties = ['starter', 'skilled', 'expert']
  const allowedStatuses = ['draft', 'review', 'active']

  if (!title || !summary) return { ok: false, error: 'Add a title and short description.' }
  if (!allowedCategories.includes(input.category)) return { ok: false, error: 'Choose a category.' }
  if (!allowedDifficulties.includes(input.difficulty))
    return { ok: false, error: 'Choose a difficulty.' }
  if (!allowedStatuses.includes(input.status)) return { ok: false, error: 'Choose a valid status.' }

  const modules = (Array.isArray(input.modules) ? input.modules : [])
    .slice(0, 12)
    .map((module) => ({
      title: text(module.title, 120),
      intro: text(module.intro, 500),
      questions: (Array.isArray(module.questions) ? module.questions : [])
        .slice(0, 30)
        .map((question) => ({
          prompt: text(question.prompt, 500),
          answers: (Array.isArray(question.answers) ? question.answers : [])
            .slice(0, 6)
            .map((answer) => ({
              text: text(answer.text, 240),
              isCorrect: answer.isCorrect === true,
            })),
          correctFeedback: text(question.correctFeedback, 180),
          wrongFeedback: text(question.wrongFeedback, 180),
        })),
    }))

  if (!modules.length || modules.some((module) => !module.title || !module.questions.length)) {
    return { ok: false, error: 'Each curriculum needs a named module and at least one question.' }
  }
  if (
    modules.some((module) =>
      module.questions.some(
        (question) =>
          !question.prompt ||
          question.answers.length < 2 ||
          question.answers.some((answer) => !answer.text) ||
          !question.answers.some((answer) => answer.isCorrect),
      ),
    )
  ) {
    return { ok: false, error: 'Each question needs two answers and one marked correct.' }
  }

  try {
    const payload = await getPayloadClient()
    await payload.create({
      collection: 'curricula',
      overrideAccess: false,
      user,
      data: {
        title,
        summary,
        category: input.category,
        difficulty: input.difficulty,
        status: input.status,
        estimatedMinutes: Math.max(1, Math.min(180, Number(input.estimatedMinutes) || 8)),
        modules,
      },
    })
    return { ok: true }
  } catch (error) {
    return { ok: false, error: messageFromError(error, 'Could not save the curriculum.') }
  }
}

export async function createCohortAction(input: {
  name: string
  code: string
}): Promise<ActionResult> {
  const user = await appAuth.currentUser()
  if (!user || user.role !== 'trainer') return { ok: false, error: 'Trainer access required.' }
  const name = text(input.name, 100)
  const code = text(input.code, 24)
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
  if (!name || code.length < 2) return { ok: false, error: 'Add a cohort name and short code.' }

  try {
    const payload = await getPayloadClient()
    await payload.create({
      collection: 'cohorts',
      overrideAccess: false,
      user,
      data: { name, code, status: 'active', trainers: [user.id] },
    })
    return { ok: true }
  } catch (error) {
    return { ok: false, error: messageFromError(error, 'Could not create the cohort.') }
  }
}

export async function updateUserPermissionsAction(input: {
  userId: string
  role: 'trainer' | 'trainee'
  status: 'active' | 'paused'
  cohort?: string
}): Promise<ActionResult> {
  const user = await appAuth.currentUser()
  if (!user || user.role !== 'trainer') return { ok: false, error: 'Trainer access required.' }
  if (
    !['trainer', 'trainee'].includes(input.role) ||
    !['active', 'paused'].includes(input.status)
  ) {
    return { ok: false, error: 'Choose valid account permissions.' }
  }

  try {
    const payload = await getPayloadClient()
    await payload.update({
      collection: 'users',
      id: input.userId,
      overrideAccess: false,
      user,
      data: {
        role: input.role,
        status: input.status,
        cohort: input.cohort || null,
      },
    })
    return { ok: true }
  } catch (error) {
    return { ok: false, error: messageFromError(error, 'Could not update that person.') }
  }
}

export async function updateProfileAction(input: {
  avatar: string
  statusMessage: string
}): Promise<ActionResult> {
  const user = await appAuth.currentUser()
  if (!user) return { ok: false, error: 'Sign in again to update your profile.' }
  const avatars = ['panda', 'fox', 'owl', 'tiger', 'koala', 'frog']
  if (!avatars.includes(input.avatar)) return { ok: false, error: 'Choose a valid avatar.' }

  try {
    const payload = await getPayloadClient()
    await payload.update({
      collection: 'users',
      id: user.id,
      overrideAccess: false,
      user,
      data: {
        avatar: input.avatar as 'panda' | 'fox' | 'owl' | 'tiger' | 'koala' | 'frog',
        statusMessage: text(input.statusMessage, 100),
      },
    })
    return { ok: true }
  } catch (error) {
    return { ok: false, error: messageFromError(error, 'Could not update your profile.') }
  }
}

export async function checkAnswerAction(input: {
  curriculumId: string
  questionId: string
  answerId: string
}): Promise<ActionResult<{ correct: boolean; message: string }>> {
  const user = await appAuth.currentUser()
  if (!user) return { ok: false, error: 'Sign in again to keep playing.' }

  try {
    const payload = await getPayloadClient()
    await payload.findByID({
      collection: 'curricula',
      id: input.curriculumId,
      overrideAccess: false,
      user,
      depth: 0,
    })
    const curriculum = await payload.findByID({
      collection: 'curricula',
      id: input.curriculumId,
      overrideAccess: true,
      depth: 0,
    })
    const question = (curriculum.modules ?? [])
      .flatMap((module) => module.questions ?? [])
      .find((item) => item.id === input.questionId)
    const correct = Boolean(
      question?.answers?.some((answer) => answer.id === input.answerId && answer.isCorrect),
    )
    return {
      ok: true,
      data: {
        correct,
        message: correct
          ? question?.correctFeedback || 'That brain cell just did a victory lap.'
          : question?.wrongFeedback || 'Plot twist. Give it another think.',
      },
    }
  } catch (error) {
    return { ok: false, error: messageFromError(error, 'Could not check that answer.') }
  }
}

export async function submitAttemptAction(input: {
  curriculumId: string
  selectedAnswers: Array<{ questionId: string; answerId: string }>
}): Promise<ActionResult<{ score: number; reaction: string }>> {
  const user = await appAuth.currentUser()
  if (!user) return { ok: false, error: 'Sign in again to save your score.' }

  const selectedAnswers = (Array.isArray(input.selectedAnswers) ? input.selectedAnswers : [])
    .slice(0, 100)
    .map((answer) => ({
      questionId: text(answer.questionId, 80),
      answerId: text(answer.answerId, 80),
    }))
    .filter((answer) => answer.questionId && answer.answerId)

  try {
    const payload = await getPayloadClient()
    const attempt = await payload.create({
      collection: 'attempts',
      overrideAccess: false,
      user,
      draft: false,
      data: {
        trainee: user.id,
        curriculum: input.curriculumId,
        selectedAnswers,
      },
    })
    return {
      ok: true,
      data: {
        score: attempt.score ?? 0,
        reaction: attempt.reaction ?? 'Challenge complete',
      },
    }
  } catch (error) {
    return { ok: false, error: messageFromError(error, 'Could not save your score.') }
  }
}
