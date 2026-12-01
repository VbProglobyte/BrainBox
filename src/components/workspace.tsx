'use client'

import Image from 'next/image'
import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { Curriculum, User } from '@/payload-types'
import type { WorkspaceData } from '@/lib/workspace-data'
import {
  checkAnswerAction,
  createCohortAction,
  createCurriculumAction,
  logoutAction,
  submitAttemptAction,
  updateProfileAction,
  updateUserPermissionsAction,
} from '@/app/(frontend)/actions'
import { BrainBrand } from '@/components/brain-brand'

const avatars: Record<string, string> = {
  panda: '🐼',
  fox: '🦊',
  owl: '🦉',
  tiger: '🐯',
  koala: '🐨',
  frog: '🐸',
}

const navByRole = {
  trainer: [
    ['overview', 'Overview', 'grid'],
    ['curriculum', 'Curriculum', 'book'],
    ['people', 'People', 'users'],
    ['progress', 'Progress', 'chart'],
  ],
  trainee: [
    ['today', 'Today', 'home'],
    ['challenges', 'Challenges', 'spark'],
    ['progress', 'Progress', 'chart'],
    ['profile', 'Profile', 'user'],
  ],
} as const

function Icon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="2" />
        <rect x="14" y="3" width="7" height="7" rx="2" />
        <rect x="3" y="14" width="7" height="7" rx="2" />
        <rect x="14" y="14" width="7" height="7" rx="2" />
      </>
    ),
    book: (
      <>
        <path d="M4 4.5A3.5 3.5 0 0 1 7.5 3H11v16H7.5A3.5 3.5 0 0 0 4 22Z" />
        <path d="M20 4.5A3.5 3.5 0 0 0 16.5 3H13v16h3.5A3.5 3.5 0 0 1 20 22Z" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20c.5-4 2.5-6 6-6s5.5 2 6 6M16 5.5a3 3 0 0 1 0 5.5M17 14c2.7.5 4 2.5 4 5" />
      </>
    ),
    chart: (
      <>
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </>
    ),
    home: (
      <>
        <path d="m3 11 9-8 9 8" />
        <path d="M5.5 9.5V21h13V9.5M9 21v-7h6v7" />
      </>
    ),
    spark: (
      <>
        <path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6Z" />
        <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8Z" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c.7-4.1 3.4-6 8-6s7.3 1.9 8 6" />
      </>
    ),
  }
  return (
    <svg
      className="h-5 w-5 fill-none stroke-current stroke-[1.8]"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

function MetricCard({
  label,
  value,
  note,
  accent,
}: {
  label: string
  value: string | number
  note: string
  accent: string
}) {
  return (
    <article className="rounded-[22px] border border-[#e6e8ef] bg-white p-5">
      <div className={`mb-5 h-1.5 w-10 rounded-full ${accent}`} />
      <p className="text-[10px] font-extrabold uppercase tracking-[0.17em] text-[#9298aa]">
        {label}
      </p>
      <div className="font-display mt-2 text-3xl font-extrabold tracking-[-0.045em] text-[#17204f]">
        {value}
      </div>
      <p className="mt-2 text-xs text-[#7d849a]">{note}</p>
    </article>
  )
}

function CurriculumCard({ curriculum, onPlay }: { curriculum: Curriculum; onPlay?: () => void }) {
  const questionCount = (curriculum.modules ?? []).reduce(
    (total, module) => total + (module.questions?.length ?? 0),
    0,
  )
  return (
    <article className="group rounded-[22px] border border-[#e5e7ee] bg-white p-5 shadow-[0_10px_28px_rgba(23,32,79,.05)] transition hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(23,32,79,.1)]">
      <div className="flex items-start justify-between gap-4">
        <span className="rounded-full bg-[#f7e2e2] px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.13em] text-[#b75b63]">
          {curriculum.category}
        </span>
        <span className="text-xs font-bold text-[#8d94a8]">{curriculum.estimatedMinutes} min</span>
      </div>
      <h3 className="font-display mt-5 text-xl font-extrabold leading-tight tracking-[-0.035em] text-[#17204f]">
        {curriculum.title}
      </h3>
      <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#747c94]">{curriculum.summary}</p>
      <div className="mt-5 flex items-center justify-between border-t border-[#eceef3] pt-4">
        <span className="text-[11px] font-bold text-[#8d94a8]">
          {questionCount} questions · {curriculum.difficulty}
        </span>
        {onPlay && (
          <button
            className="rounded-xl bg-[#17204f] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#2d3770]"
            onClick={onPlay}
          >
            Play →
          </button>
        )}
      </div>
    </article>
  )
}

type BuilderQuestion = {
  prompt: string
  answers: Array<{ text: string; isCorrect: boolean }>
  correctFeedback: string
  wrongFeedback: string
}

function CurriculumBuilder({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState('')
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [moduleTitle, setModuleTitle] = useState('Module 1')
  const [category, setCategory] = useState<Curriculum['category']>('knowledge')
  const [difficulty, setDifficulty] = useState<Curriculum['difficulty']>('starter')
  const [status, setStatus] = useState<Curriculum['status']>('draft')
  const [questions, setQuestions] = useState<BuilderQuestion[]>([
    {
      prompt: '',
      answers: [
        { text: '', isCorrect: true },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
      ],
      correctFeedback: 'Nailed it. Your brain deserves a tiny parade.',
      wrongFeedback: 'Plot twist. Try the answer with the clearest next step.',
    },
  ])

  const patchQuestion = (index: number, patch: Partial<BuilderQuestion>) =>
    setQuestions((items) =>
      items.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    )

  const save = () => {
    setError('')
    startTransition(async () => {
      const result = await createCurriculumAction({
        title,
        summary,
        category,
        difficulty,
        status,
        estimatedMinutes: Math.max(4, questions.length * 2),
        modules: [{ title: moduleTitle, intro: '', questions }],
      })
      if (!result.ok) {
        setError(result.error)
        return
      }
      router.refresh()
      onClose()
    })
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#11183d]/78 p-4 backdrop-blur-sm">
      <div className="mx-auto my-4 max-w-5xl rounded-[30px] bg-[#f7f7f2] shadow-2xl">
        <header className="sticky top-0 z-10 flex items-center justify-between rounded-t-[30px] border-b border-[#e3e5eb] bg-[#f7f7f2]/95 px-6 py-5 backdrop-blur sm:px-8">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#d77880]">
              Curriculum studio
            </p>
            <h2 className="font-display mt-1 text-2xl font-extrabold tracking-[-0.04em]">
              Build a learning sprint
            </h2>
          </div>
          <button
            className="grid h-10 w-10 place-items-center rounded-full bg-white text-xl text-[#17204f] shadow-sm"
            onClick={onClose}
            aria-label="Close builder"
          >
            ×
          </button>
        </header>

        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_1.45fr]">
          <section className="space-y-4">
            <div className="rounded-[22px] bg-[#17204f] p-6 text-white">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8ee5df]">
                Structure
              </span>
              <h3 className="font-display mt-2 text-2xl font-extrabold">The big picture</h3>
              <p className="mt-2 text-sm leading-6 text-white/60">
                Set the purpose first, then create quick questions with a clear answer key.
              </p>
            </div>
            {[
              ['Curriculum title', title, setTitle, 'Handling the tricky stuff'],
              ['Module title', moduleTitle, setModuleTitle, 'Module 1'],
            ].map(([label, value, setter, placeholder]) => (
              <label className="block" key={label as string}>
                <span className="mb-2 block text-xs font-bold text-[#5f677e]">
                  {label as string}
                </span>
                <input
                  className="w-full rounded-2xl border border-[#dfe2e9] bg-white px-4 py-3 text-sm outline-none focus:border-[#17204f]"
                  value={value as string}
                  onChange={(event) => (setter as (value: string) => void)(event.target.value)}
                  placeholder={placeholder as string}
                />
              </label>
            ))}
            <label className="block">
              <span className="mb-2 block text-xs font-bold text-[#5f677e]">
                What will people learn?
              </span>
              <textarea
                className="min-h-28 w-full resize-none rounded-2xl border border-[#dfe2e9] bg-white px-4 py-3 text-sm outline-none focus:border-[#17204f]"
                value={summary}
                onChange={(event) => setSummary(event.target.value)}
                placeholder="A short, practical learning goal…"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <select
                className="rounded-2xl border border-[#dfe2e9] bg-white px-3 py-3 text-sm"
                value={category}
                onChange={(event) => setCategory(event.target.value as Curriculum['category'])}
              >
                {['onboarding', 'compliance', 'product', 'leadership', 'knowledge'].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <select
                className="rounded-2xl border border-[#dfe2e9] bg-white px-3 py-3 text-sm"
                value={difficulty}
                onChange={(event) => setDifficulty(event.target.value as Curriculum['difficulty'])}
              >
                {['starter', 'skilled', 'expert'].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>
            <select
              className="w-full rounded-2xl border border-[#dfe2e9] bg-white px-3 py-3 text-sm"
              value={status}
              onChange={(event) => setStatus(event.target.value as Curriculum['status'])}
            >
              <option value="draft">Save as draft</option>
              <option value="review">Move to review</option>
              <option value="active">Publish to trainees</option>
            </select>
          </section>

          <section className="space-y-4">
            {questions.map((question, questionIndex) => (
              <article
                className="rounded-[22px] border border-[#e1e4ea] bg-white p-5"
                key={questionIndex}
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-[#f4c6c5] text-xs font-extrabold text-[#8e3e48]">
                    {questionIndex + 1}
                  </span>
                  {questions.length > 1 && (
                    <button
                      className="text-xs font-bold text-[#b55d65]"
                      onClick={() =>
                        setQuestions((items) => items.filter((_, index) => index !== questionIndex))
                      }
                    >
                      Remove
                    </button>
                  )}
                </div>
                <textarea
                  className="min-h-20 w-full resize-none rounded-xl border border-[#e2e4ea] px-3 py-3 text-sm font-semibold outline-none focus:border-[#17204f]"
                  value={question.prompt}
                  onChange={(event) => patchQuestion(questionIndex, { prompt: event.target.value })}
                  placeholder="Write the question…"
                />
                <div className="mt-4 space-y-2">
                  {question.answers.map((answer, answerIndex) => (
                    <label
                      className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${answer.isCorrect ? 'border-[#55c6b7] bg-[#effbf8]' : 'border-[#e5e7ec]'}`}
                      key={answerIndex}
                    >
                      <input
                        type="radio"
                        checked={answer.isCorrect}
                        onChange={() =>
                          patchQuestion(questionIndex, {
                            answers: question.answers.map((item, index) => ({
                              ...item,
                              isCorrect: index === answerIndex,
                            })),
                          })
                        }
                        name={`correct-${questionIndex}`}
                      />
                      <input
                        className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                        value={answer.text}
                        onChange={(event) =>
                          patchQuestion(questionIndex, {
                            answers: question.answers.map((item, index) =>
                              index === answerIndex ? { ...item, text: event.target.value } : item,
                            ),
                          })
                        }
                        placeholder={`Answer ${answerIndex + 1}`}
                      />
                      {answer.isCorrect && (
                        <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#258f80]">
                          Correct
                        </span>
                      )}
                    </label>
                  ))}
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <input
                    className="rounded-xl bg-[#effbf8] px-3 py-2.5 text-xs outline-none"
                    value={question.correctFeedback}
                    onChange={(event) =>
                      patchQuestion(questionIndex, { correctFeedback: event.target.value })
                    }
                    placeholder="Funny correct feedback"
                  />
                  <input
                    className="rounded-xl bg-[#fff0f0] px-3 py-2.5 text-xs outline-none"
                    value={question.wrongFeedback}
                    onChange={(event) =>
                      patchQuestion(questionIndex, { wrongFeedback: event.target.value })
                    }
                    placeholder="Funny wrong feedback"
                  />
                </div>
              </article>
            ))}
            <button
              className="w-full rounded-2xl border-2 border-dashed border-[#b8bdcb] px-4 py-4 text-sm font-extrabold text-[#5f677e] hover:border-[#17204f]"
              onClick={() =>
                setQuestions((items) => [
                  ...items,
                  {
                    prompt: '',
                    answers: [
                      { text: '', isCorrect: true },
                      { text: '', isCorrect: false },
                      { text: '', isCorrect: false },
                    ],
                    correctFeedback: 'Yes! Tiny victory dance approved.',
                    wrongFeedback: 'Not quite. Your brain is buffering beautifully.',
                  },
                ])
              }
            >
              + Add another question
            </button>
          </section>
        </div>

        <footer className="flex flex-col gap-3 border-t border-[#e1e4ea] px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p className="text-sm font-medium text-[#ad4a54]">{error}</p>
          <button
            className="rounded-2xl bg-[#17204f] px-7 py-3.5 text-sm font-extrabold text-white disabled:opacity-50"
            disabled={isPending}
            onClick={save}
          >
            {isPending ? 'Saving the fun…' : 'Save curriculum →'}
          </button>
        </footer>
      </div>
    </div>
  )
}

function Quiz({ curriculum, onClose }: { curriculum: Curriculum; onClose: () => void }) {
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<Array<{ questionId: string; answerId: string }>>([])
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null)
  const [result, setResult] = useState<{ score: number; reaction: string } | null>(null)
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()
  const questions = useMemo(
    () => (curriculum.modules ?? []).flatMap((module) => module.questions ?? []),
    [curriculum],
  )
  const question = questions[index]

  const choose = (answerId: string) => {
    if (!question?.id || feedback) return
    startTransition(async () => {
      const checked = await checkAnswerAction({
        curriculumId: curriculum.id,
        questionId: question.id!,
        answerId,
      })
      if (!checked.ok || !checked.data) {
        setError(checked.ok ? 'Could not check that answer.' : checked.error)
        return
      }
      setSelected((answers) => [
        ...answers.filter((item) => item.questionId !== question.id),
        { questionId: question.id!, answerId },
      ])
      setFeedback(checked.data)
    })
  }

  const next = () => {
    if (index < questions.length - 1) {
      setIndex((value) => value + 1)
      setFeedback(null)
      setError('')
      return
    }
    startTransition(async () => {
      const saved = await submitAttemptAction({
        curriculumId: curriculum.id,
        selectedAnswers: selected,
      })
      if (!saved.ok || !saved.data) {
        setError(saved.ok ? 'Could not save your score.' : saved.error)
        return
      }
      setResult(saved.data)
    })
  }

  if (!question) return null

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#11183d]/82 p-4 backdrop-blur-sm">
      <section className="relative w-full max-w-2xl overflow-hidden rounded-[30px] bg-[#f8f8f3] shadow-2xl">
        <div className="h-2 bg-[#e5e8ee]">
          <div
            className="h-full bg-[#62d2c5] transition-all"
            style={{ width: `${result ? 100 : ((index + 1) / questions.length) * 100}%` }}
          />
        </div>
        <button
          className="absolute right-5 top-6 z-10 grid h-10 w-10 place-items-center rounded-full bg-white text-xl shadow-sm"
          onClick={onClose}
          aria-label="Close challenge"
        >
          ×
        </button>
        {result ? (
          <div className="px-7 py-14 text-center sm:px-12">
            <div className="mx-auto grid h-28 w-28 place-items-center rounded-full bg-[#f3cdcb] text-6xl">
              {result.score >= 80 ? '🥳' : result.score >= 50 ? '🤓' : '😵‍💫'}
            </div>
            <p className="mt-7 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#d77880]">
              Challenge complete
            </p>
            <h2 className="font-display mt-2 text-5xl font-extrabold tracking-[-0.06em]">
              {result.score}%
            </h2>
            <p className="mt-3 text-lg font-bold text-[#576079]">{result.reaction}</p>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#7c8499]">
              Your score is saved to your progress report. Brains grow through reps, not perfection.
            </p>
            <button
              className="mt-8 rounded-2xl bg-[#17204f] px-7 py-3.5 text-sm font-extrabold text-white"
              onClick={onClose}
            >
              Back to challenges
            </button>
          </div>
        ) : (
          <div className="px-6 py-9 sm:px-10 sm:py-11">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#d77880]">
              {curriculum.title} · {index + 1}/{questions.length}
            </span>
            <h2 className="font-display mt-5 pr-12 text-3xl font-extrabold leading-tight tracking-[-0.045em]">
              {question.prompt}
            </h2>
            <div className="mt-7 grid gap-3">
              {(question.answers ?? []).map((answer, answerIndex) => {
                const picked = selected.some(
                  (item) => item.questionId === question.id && item.answerId === answer.id,
                )
                return (
                  <button
                    className={`flex items-center gap-4 rounded-2xl border-2 p-4 text-left text-sm font-bold transition ${picked ? (feedback?.correct ? 'border-[#58c3ae] bg-[#ecfaf6]' : 'border-[#e7838a] bg-[#fff0f0]') : 'border-[#e2e4ea] bg-white hover:-translate-y-0.5 hover:border-[#17204f]'}`}
                    disabled={Boolean(feedback) || isPending}
                    key={answer.id ?? answerIndex}
                    onClick={() => answer.id && choose(answer.id)}
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#f0f1f5] text-xs">
                      {String.fromCharCode(65 + answerIndex)}
                    </span>
                    {answer.text}
                  </button>
                )
              })}
            </div>
            {feedback && (
              <div
                className={`mt-6 flex items-center gap-4 rounded-2xl p-4 ${feedback.correct ? 'bg-[#def6ef] text-[#187466]' : 'bg-[#ffe7e7] text-[#a3444c]'}`}
              >
                <span className="text-4xl">{feedback.correct ? '🤓' : '😵‍💫'}</span>
                <div>
                  <strong className="block">
                    {feedback.correct ? 'Correct!' : 'Not this time'}
                  </strong>
                  <p className="mt-1 text-sm">{feedback.message}</p>
                </div>
              </div>
            )}
            {error && <p className="mt-4 text-sm font-bold text-[#a3444c]">{error}</p>}
            <div className="mt-7 flex justify-end">
              <button
                className="rounded-2xl bg-[#17204f] px-6 py-3 text-sm font-extrabold text-white disabled:opacity-40"
                disabled={!feedback || isPending}
                onClick={next}
              >
                {index === questions.length - 1 ? 'Finish & score it' : 'Next question →'}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

function TrainerWorkspace({ user, data }: { user: User; data: WorkspaceData }) {
  const router = useRouter()
  const [section, setSection] = useState('overview')
  const [builderOpen, setBuilderOpen] = useState(false)
  const [selectedPerson, setSelectedPerson] = useState<User | null>(null)
  const [cohortName, setCohortName] = useState('')
  const [cohortCode, setCohortCode] = useState('')
  const [cohortError, setCohortError] = useState('')
  const [isPending, startTransition] = useTransition()
    const [peopleSearch, setPeopleSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | 'trainer' | 'trainee'>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all')
  const [cohortFilter, setCohortFilter] = useState('all')
  const [peopleSort, setPeopleSort] = useState<'name-asc' | 'name-desc' | 'role' | 'cohort'>('name-asc')

  const filteredUsers = useMemo(() => {
    const query = peopleSearch.trim().toLowerCase()
    const getCohortId = (person: User) =>
      typeof person.cohort === 'object' && person.cohort ? String(person.cohort.id) : person.cohort ? String(person.cohort) : ''
    const getCohortName = (person: User) => {
      const id = getCohortId(person)
      return data.cohorts.find((c) => String(c.id) === id)?.name ?? 'zzz'
    }

    return data.users
      .filter((person) => {
        if (roleFilter !== 'all' && person.role !== roleFilter) return false
        if (statusFilter !== 'all' && person.status !== statusFilter) return false
        const cid = getCohortId(person)
        if (cohortFilter === 'unassigned' && cid !== '') return false
        if (cohortFilter !== 'all' && cohortFilter !== 'unassigned' && cid !== cohortFilter) return false
        if (query) {
          const hay = `${person.name ?? ''} ${person.email ?? ''}`.toLowerCase()
          if (!hay.includes(query)) return false
        }
        return true
      })
      .sort((a, b) => {
        if (peopleSort === 'name-desc') return (b.name ?? '').localeCompare(a.name ?? '')
        if (peopleSort === 'role') return (a.role ?? '').localeCompare(b.role ?? '') || (a.name ?? '').localeCompare(b.name ?? '')
        if (peopleSort === 'cohort') return getCohortName(a).localeCompare(getCohortName(b)) || (a.name ?? '').localeCompare(b.name ?? '')
        return (a.name ?? '').localeCompare(b.name ?? '')
      })
  }, [data.users, data.cohorts, peopleSearch, roleFilter, statusFilter, cohortFilter, peopleSort])

  const activeUsers = data.users.filter((person) => person.status === 'active')
  const trainees = data.users.filter((person) => person.role === 'trainee')
  const average = data.attempts.length
    ? Math.round(
        data.attempts.reduce((sum, attempt) => sum + (attempt.score ?? 0), 0) /
          data.attempts.length,
      )
    : 0

  const saveUser = (person: User, role: User['role'], status: User['status'], cohort: string) => {
    startTransition(async () => {
      const result = await updateUserPermissionsAction({ userId: person.id, role, status, cohort })
      if (result.ok) router.refresh()
    })
  }

  const createCohort = () => {
    setCohortError('')
    startTransition(async () => {
      const result = await createCohortAction({ name: cohortName, code: cohortCode })
      if (!result.ok) {
        setCohortError(result.error)
        return
      }
      setCohortName('')
      setCohortCode('')
      router.refresh()
    })
  }

  return (
    <>
      {section === 'overview' && (
        <>
          <section className="overflow-hidden rounded-[28px] bg-[#17204f] px-7 py-8 text-white sm:px-9">
            <div className="flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
              <div>
                <span className="rounded-full bg-[#8ee5df]/12 px-3 py-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#8ee5df]">
                  Trainer command center
                </span>
                <h1 className="font-display mt-5 text-4xl font-extrabold tracking-[-0.055em] sm:text-5xl">
                  Build skills people
                  <br />
                  actually remember.
                </h1>
                <p className="mt-4 max-w-xl text-sm leading-7 text-white/58">
                  Create playful curriculum, organize cohorts, and spot where your team needs the
                  next confidence boost.
                </p>
              </div>
              <button
                className="w-fit rounded-2xl bg-[#f09a9f] px-6 py-3.5 text-sm font-extrabold text-[#17204f]"
                onClick={() => setBuilderOpen(true)}
              >
                + Build curriculum
              </button>
            </div>
          </section>
          <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Active learners"
              value={activeUsers.length}
              note={`${trainees.length} trainee accounts`}
              accent="bg-[#62d2c5]"
            />
            <MetricCard
              label="Live curriculum"
              value={data.curricula.filter((item) => item.status === 'active').length}
              note={`${data.curricula.length} total programs`}
              accent="bg-[#f09a9f]"
            />
            <MetricCard
              label="Average score"
              value={`${average}%`}
              note={`${data.attempts.length} completed attempts`}
              accent="bg-[#f1c95b]"
            />
            <MetricCard
              label="Cohorts"
              value={data.cohorts.length}
              note="Group progress at a glance"
              accent="bg-[#86a8ee]"
            />
          </section>
          <section className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_.6fr]">
            <div className="rounded-[24px] border border-[#e5e7ee] bg-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.17em] text-[#9298aa]">
                    Portfolio
                  </p>
                  <h2 className="font-display mt-1 text-2xl font-extrabold tracking-[-0.04em]">
                    Curriculum health
                  </h2>
                </div>
                <button
                  className="text-xs font-extrabold text-[#d77880]"
                  onClick={() => setSection('curriculum')}
                >
                  View board →
                </button>
              </div>
              <div className="mt-6 space-y-3">
                {data.curricula.slice(0, 4).map((item) => (
                  <div
                    className="flex items-center gap-4 rounded-2xl bg-[#f7f7f3] p-4"
                    key={item.id}
                  >
                    <span
                      className={`h-3 w-3 rounded-full ${item.status === 'active' ? 'bg-[#54c4ae]' : item.status === 'review' ? 'bg-[#f0be4d]' : 'bg-[#b7bdcc]'}`}
                    />
                    <div className="min-w-0 flex-1">
                      <strong className="block truncate text-sm">{item.title}</strong>
                      <span className="text-xs text-[#8a91a5]">
                        {item.category} · {item.difficulty}
                      </span>
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-[9px] font-extrabold uppercase text-[#676f86]">
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-[24px] bg-[#f1d2d0] p-6">
              <span className="text-5xl">🧠</span>
              <h2 className="font-display mt-5 text-2xl font-extrabold tracking-[-0.04em]">
                Team brainpower
              </h2>
              <p className="mt-3 text-sm leading-6 text-[#71535d]">
                Every completed challenge is a signal. Use the progress view to find the next
                coaching moment.
              </p>
              <button
                className="mt-6 text-sm font-extrabold text-[#17204f]"
                onClick={() => setSection('progress')}
              >
                Open insights →
              </button>
            </div>
          </section>
        </>
      )}

      {section === 'curriculum' && (
        <section>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#d77880]">
                Curriculum board
              </p>
              <h1 className="font-display mt-2 text-4xl font-extrabold tracking-[-0.05em]">
                From idea to “I got it.”
              </h1>
              <p className="mt-2 text-sm text-[#778097]">
                A board view inspired by the way modern teams plan work.
              </p>
            </div>
            <button
              className="rounded-2xl bg-[#17204f] px-5 py-3 text-sm font-extrabold text-white"
              onClick={() => setBuilderOpen(true)}
            >
              + New curriculum
            </button>
          </div>
          <div className="mt-7 grid gap-5 xl:grid-cols-3">
            {(
              [
                ['draft', 'Ideas & drafts', '#b5bbc9'],
                ['review', 'Ready for review', '#efc15a'],
                ['active', 'Live with learners', '#5cc8b4'],
              ] as const
            ).map(([status, title, color]) => (
              <div className="rounded-[24px] bg-[#eef0f4] p-4" key={status}>
                <div className="mb-4 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
                    <h2 className="text-sm font-extrabold">{title}</h2>
                  </div>
                  <span className="rounded-full bg-white px-2 py-1 text-[10px] font-bold text-[#8b92a5]">
                    {data.curricula.filter((item) => item.status === status).length}
                  </span>
                </div>
                <div className="space-y-3">
                  {data.curricula
                    .filter((item) => item.status === status)
                    .map((item) => (
                      <CurriculumCard curriculum={item} key={item.id} />
                    ))}
                  {!data.curricula.some((item) => item.status === status) && (
                    <div className="rounded-2xl border-2 border-dashed border-[#d5d8e0] px-4 py-10 text-center text-xs font-semibold text-[#9ba1b1]">
                      Nothing here yet
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

       {section === 'people' && (
        <section>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#d77880]">
              People & permissions
            </p>
            <h1 className="font-display mt-2 text-4xl font-extrabold tracking-[-0.05em]">
              Your learning crew
            </h1>
            <p className="mt-2 text-sm text-[#778097]">
              Manage account access, roles, and cohort placement.
            </p>
          </div>
          <div className="mt-7 flex flex-col gap-3 rounded-[22px] bg-[#17204f] p-4 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <strong className="text-sm text-white">Create a cohort</strong>
              <p className="mt-1 text-xs text-white/45">Group learners for focused reporting.</p>
            </div>
            <input
              className="rounded-xl border border-white/10 bg-white/8 px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/35"
              value={cohortName}
              onChange={(event) => setCohortName(event.target.value)}
              placeholder="Cohort name"
            />
            <input
              className="w-32 rounded-xl border border-white/10 bg-white/8 px-3 py-2.5 text-sm uppercase text-white outline-none placeholder:text-white/35"
              value={cohortCode}
              onChange={(event) => setCohortCode(event.target.value)}
              placeholder="CODE"
            />
            <button
              className="rounded-xl bg-[#8ee5df] px-5 py-2.5 text-xs font-extrabold text-[#17204f] disabled:opacity-50"
              disabled={isPending}
              onClick={createCohort}
            >
              Create
            </button>
          </div>
          {cohortError && <p className="mt-2 text-sm font-bold text-[#a84750]">{cohortError}</p>}

          <div className="mt-7 flex flex-col gap-3 rounded-[20px] border border-[#e2e5eb] bg-white p-4 lg:flex-row lg:items-center">
            <input
              className="min-w-0 flex-1 rounded-xl border border-[#e2e5eb] bg-[#f8f8f4] px-3.5 py-2 text-sm text-[#17204f] outline-none placeholder:text-[#9298a9] focus:border-[#17204f] focus:bg-white"
              value={peopleSearch}
              onChange={(e) => setPeopleSearch(e.target.value)}
              placeholder="Search by name or email..."
            />
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by role"
                className="rounded-xl border border-[#e2e5eb] bg-[#f8f8f4] px-3 py-2 text-xs font-bold text-[#17204f] outline-none"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as 'all' | 'trainer' | 'trainee')}
              >
                <option value="all">All roles</option>
                <option value="trainer">Trainers</option>
                <option value="trainee">Trainees</option>
              </select>

              <select
                aria-label="Filter by cohort"
                className="rounded-xl border border-[#e2e5eb] bg-[#f8f8f4] px-3 py-2 text-xs font-bold text-[#17204f] outline-none"
                value={cohortFilter}
                onChange={(e) => setCohortFilter(e.target.value)}
              >
                <option value="all">All cohorts</option>
                <option value="unassigned">Unassigned</option>
                {data.cohorts.map((cohort) => (
                  <option key={cohort.id} value={String(cohort.id)}>
                    {cohort.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by status"
                className="rounded-xl border border-[#e2e5eb] bg-[#f8f8f4] px-3 py-2 text-xs font-bold text-[#17204f] outline-none"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'paused')}
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
              </select>

              <select
                aria-label="Sort people"
                className="rounded-xl border border-[#e2e5eb] bg-[#f8f8f4] px-3 py-2 text-xs font-bold text-[#17204f] outline-none"
                value={peopleSort}
                onChange={(e) =>
                  setPeopleSort(e.target.value as 'name-asc' | 'name-desc' | 'role' | 'cohort')
                }
              >
                <option value="name-asc">Sort: Name (A–Z)</option>
                <option value="name-desc">Sort: Name (Z–A)</option>
                <option value="role">Sort: Role</option>
                <option value="cohort">Sort: Cohort</option>
              </select>

              {(peopleSearch || roleFilter !== 'all' || cohortFilter !== 'all' || statusFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setPeopleSearch('')
                    setRoleFilter('all')
                    setCohortFilter('all')
                    setStatusFilter('all')
                  }}
                  className="rounded-xl px-2.5 py-2 text-xs font-extrabold text-[#d77880] hover:bg-[#fff1f1]"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 overflow-hidden rounded-[24px] border border-[#e2e5eb] bg-white">
            <div className="hidden grid-cols-[1.4fr_.7fr_.7fr_1fr_auto] gap-4 border-b border-[#e7e9ee] bg-[#f8f8f4] px-5 py-3 text-[10px] font-extrabold uppercase tracking-wider text-[#9298a9] md:grid">
              <span>Person ({filteredUsers.length})</span>
              <span>Role</span>
              <span>Status</span>
              <span>Cohort</span>
              <span>Save</span>
            </div>
            {filteredUsers.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#778097]">
                No team members match your current filters.
              </div>
            ) : (
              filteredUsers.map((person) => (
                <UserRow
                  key={person.id}
                  person={person}
                  cohorts={data.cohorts}
                  pending={isPending}
                  onInspect={() => setSelectedPerson(person)}
                  onSave={saveUser}
                />
              ))
            )}
          </div>
        </section>
      )}

      {section === 'progress' && (
        <ProgressView attempts={data.attempts} users={data.users} trainer />
      )}
      {selectedPerson && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#11183d]/78 p-4 backdrop-blur-sm"
          onMouseDown={() => setSelectedPerson(null)}
        >
          <section
            className="w-full max-w-lg rounded-[28px] bg-white p-7 shadow-2xl"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#f1d2d0] text-3xl">
                  {avatars[selectedPerson.avatar ?? 'panda']}
                </span>
                <div>
                  <h2 className="font-display text-2xl font-extrabold">{selectedPerson.name}</h2>
                  <p className="text-sm text-[#858ca0]">{selectedPerson.email}</p>
                </div>
              </div>
              <button
                className="grid h-9 w-9 place-items-center rounded-full bg-[#f1f2f5] text-lg"
                onClick={() => setSelectedPerson(null)}
              >
                ×
              </button>
            </div>
            {(() => {
              const attempts = data.attempts.filter((attempt) => {
                const traineeID =
                  typeof attempt.trainee === 'object' ? attempt.trainee.id : attempt.trainee
                return traineeID === selectedPerson.id
              })
              const avg = attempts.length
                ? Math.round(
                    attempts.reduce((sum, attempt) => sum + (attempt.score ?? 0), 0) /
                      attempts.length,
                  )
                : 0
              return (
                <>
                  <div className="mt-7 grid grid-cols-3 gap-3">
                    <div className="rounded-2xl bg-[#f5f6f8] p-4">
                      <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#959bad]">
                        Average
                      </span>
                      <strong className="font-display mt-2 block text-2xl">{avg}%</strong>
                    </div>
                    <div className="rounded-2xl bg-[#f5f6f8] p-4">
                      <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#959bad]">
                        Attempts
                      </span>
                      <strong className="font-display mt-2 block text-2xl">
                        {attempts.length}
                      </strong>
                    </div>
                    <div className="rounded-2xl bg-[#f5f6f8] p-4">
                      <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#959bad]">
                        Best
                      </span>
                      <strong className="font-display mt-2 block text-2xl">
                        {attempts.length
                          ? Math.max(...attempts.map((attempt) => attempt.score ?? 0))
                          : 0}
                        %
                      </strong>
                    </div>
                  </div>
                  <div className="mt-6">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#7f879b]">
                      Recent activity
                    </h3>
                    <div className="mt-3 space-y-2">
                      {attempts.slice(0, 4).map((attempt) => (
                        <div
                          className="flex items-center justify-between rounded-xl bg-[#f8f8f4] px-4 py-3 text-sm"
                          key={attempt.id}
                        >
                          <span>
                            {typeof attempt.curriculum === 'object'
                              ? attempt.curriculum.title
                              : 'Challenge'}
                          </span>
                          <strong>{attempt.score ?? 0}%</strong>
                        </div>
                      ))}
                      {!attempts.length && (
                        <p className="rounded-xl border border-dashed border-[#dfe2e8] p-5 text-center text-sm text-[#969cad]">
                          No completed challenges yet.
                        </p>
                      )}
                    </div>
                  </div>
                </>
              )
            })()}
          </section>
        </div>
      )}
      {builderOpen && <CurriculumBuilder onClose={() => setBuilderOpen(false)} />}
      <WorkspaceShell user={user} section={section} setSection={setSection} />
    </>
  )
}

function UserRow({
  person,
  cohorts,
  pending,
  onInspect,
  onSave,
}: {
  person: User
  cohorts: WorkspaceData['cohorts']
  pending: boolean
  onInspect: () => void
  onSave: (person: User, role: User['role'], status: User['status'], cohort: string) => void
}) {
  const cohortID =
    typeof person.cohort === 'object' && person.cohort ? person.cohort.id : person.cohort || ''
  const [role, setRole] = useState(person.role)
  const [status, setStatus] = useState(person.status)
  const [cohort, setCohort] = useState(cohortID)
  return (
    <div className="grid gap-3 border-b border-[#eceef2] px-5 py-4 last:border-0 md:grid-cols-[1.4fr_.7fr_.7fr_1fr_auto] md:items-center">
      <button className="flex items-center gap-3 text-left" onClick={onInspect}>
        <span className="grid h-10 w-10 place-items-center rounded-full bg-[#f5d5d3] text-xl">
          {avatars[person.avatar ?? 'panda']}
        </span>
        <div>
          <strong className="block text-sm hover:underline">{person.name}</strong>
          <span className="text-xs text-[#8b92a5]">{person.email}</span>
        </div>
      </button>
      <select
        className="rounded-xl border border-[#dfe2e8] px-3 py-2 text-xs"
        value={role}
        onChange={(event) => setRole(event.target.value as User['role'])}
      >
        <option value="trainee">Trainee</option>
        <option value="trainer">Trainer</option>
      </select>
      <select
        className="rounded-xl border border-[#dfe2e8] px-3 py-2 text-xs"
        value={status}
        onChange={(event) => setStatus(event.target.value as User['status'])}
      >
        <option value="active">Active</option>
        <option value="paused">Paused</option>
      </select>
      <select
        className="rounded-xl border border-[#dfe2e8] px-3 py-2 text-xs"
        value={cohort}
        onChange={(event) => setCohort(event.target.value)}
      >
        <option value="">No cohort</option>
        {cohorts.map((item) => (
          <option value={item.id} key={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      <button
        className="rounded-xl bg-[#17204f] px-4 py-2 text-xs font-extrabold text-white disabled:opacity-50"
        disabled={pending}
        onClick={() => onSave(person, role, status, cohort)}
      >
        Save
      </button>
    </div>
  )
}

function ProgressView({
  attempts,
  users,
  trainer = false,
}: {
  attempts: WorkspaceData['attempts']
  users: User[]
  trainer?: boolean
}) {
  const average = attempts.length
    ? Math.round(attempts.reduce((sum, item) => sum + (item.score ?? 0), 0) / attempts.length)
    : 0
  const best = attempts.length ? Math.max(...attempts.map((item) => item.score ?? 0)) : 0
  return (
    <section>
      <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#d77880]">
        {trainer ? 'Company learning analytics' : 'Your report card'}
      </p>
      <h1 className="font-display mt-2 text-4xl font-extrabold tracking-[-0.05em]">
        {trainer ? 'See where learning lands.' : 'Progress worth bragging about.'}
      </h1>
      <p className="mt-2 text-sm text-[#778097]">
        {trainer
          ? 'Whole-team signals with room to zoom into individual performance.'
          : 'A calm, clear view of your growing brainpower.'}
      </p>
      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Average score"
          value={`${average}%`}
          note="Across completed challenges"
          accent="bg-[#62d2c5]"
        />
        <MetricCard
          label="Personal best"
          value={`${best}%`}
          note={best >= 90 ? 'Certified brain sparkle' : 'Next milestone: 90%'}
          accent="bg-[#f09a9f]"
        />
        <MetricCard
          label={trainer ? 'Learners' : 'Challenges done'}
          value={trainer ? users.filter((user) => user.role === 'trainee').length : attempts.length}
          note={trainer ? 'Across all cohorts' : 'Every rep counts'}
          accent="bg-[#f1c95b]"
        />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
        <div className="rounded-[24px] border border-[#e4e6ec] bg-white p-6">
          <h2 className="font-display text-xl font-extrabold">Recent results</h2>
          <div className="mt-5 space-y-3">
            {attempts.slice(0, 8).map((attempt) => {
              const curriculum = typeof attempt.curriculum === 'object' ? attempt.curriculum : null
              const trainee = typeof attempt.trainee === 'object' ? attempt.trainee : null
              const score = attempt.score ?? 0
              return (
                <div
                  className="flex items-center gap-4 rounded-2xl bg-[#f8f8f4] p-4"
                  key={attempt.id}
                >
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-[#e3f6f2] text-xl">
                    {score >= 80 ? '🤓' : '🧠'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <strong className="block truncate text-sm">
                      {curriculum?.title ?? 'Challenge'}
                    </strong>
                    <span className="text-xs text-[#8a91a5]">
                      {trainer && trainee ? `${trainee.name} · ` : ''}
                      {new Date(attempt.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <strong className="font-display text-lg">{score}%</strong>
                </div>
              )
            })}
            {attempts.length === 0 && (
              <div className="rounded-2xl border-2 border-dashed border-[#e1e3e9] py-12 text-center text-sm text-[#8b92a5]">
                Scores will appear after the first challenge.
              </div>
            )}
          </div>
        </div>
        <div className="rounded-[24px] bg-[#17204f] p-6 text-white">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#8ee5df]">
            Skill signal
          </p>
          <h2 className="font-display mt-2 text-2xl font-extrabold">Consistency beats cramming.</h2>
          <div className="mt-8 flex h-36 items-end gap-2">
            {[38, 54, 46, 72, 63, 84, Math.max(26, average)].map((height, index) => (
              <span
                className={`flex-1 rounded-t-lg ${index === 6 ? 'bg-[#f09a9f]' : 'bg-white/14'}`}
                style={{ height: `${height}%` }}
                key={index}
              />
            ))}
          </div>
          <div className="mt-3 flex justify-between text-[9px] font-bold text-white/35">
            <span>M</span>
            <span>T</span>
            <span>W</span>
            <span>T</span>
            <span>F</span>
            <span>S</span>
            <span>S</span>
          </div>
        </div>
      </div>
    </section>
  )
}

function TraineeWorkspace({ user, data }: { user: User; data: WorkspaceData }) {
  const router = useRouter()
  const [section, setSection] = useState('today')
  const [quiz, setQuiz] = useState<Curriculum | null>(null)
  const [profileAvatar, setProfileAvatar] = useState<NonNullable<User['avatar']>>(
    user.avatar ?? 'panda',
  )
  const [statusMessage, setStatusMessage] = useState(user.statusMessage ?? '')
  const [isPending, startTransition] = useTransition()
  const average = data.attempts.length
    ? Math.round(
        data.attempts.reduce((sum, attempt) => sum + (attempt.score ?? 0), 0) /
          data.attempts.length,
      )
    : 0

  return (
    <>
      {section === 'today' && (
        <>
          <section className="relative overflow-hidden rounded-[28px] bg-[#17204f] px-7 py-9 text-white sm:px-10">
            <div className="relative z-10 max-w-xl">
              <span className="rounded-full bg-[#8ee5df]/12 px-3 py-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#8ee5df]">
                Today&apos;s brain boost
              </span>
              <h1 className="font-display mt-5 text-4xl font-extrabold tracking-[-0.055em] sm:text-5xl">
                Hey {user.name.split(' ')[0]},<br />
                ready to level up?
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-7 text-white/58">
                A few focused minutes today will make tomorrow&apos;s work feel lighter.
              </p>
              {data.curricula[0] && (
                <button
                  className="mt-7 rounded-2xl bg-[#8ee5df] px-6 py-3.5 text-sm font-extrabold text-[#17204f]"
                  onClick={() => setQuiz(data.curricula[0])}
                >
                  Start today&apos;s challenge →
                </button>
              )}
            </div>
            <div className="absolute -bottom-24 right-[-25px] hidden h-72 w-72 rounded-full bg-[#f09a9f]/15 sm:block" />
            <Image
              className="brain-sticker absolute bottom-[-20px] right-10 hidden h-48 w-auto rotate-6 sm:block"
              src="/assets/brain-box-icon.png"
              alt=""
              width={155}
              height={192}
              unoptimized
            />
          </section>
          <section className="mt-7 grid gap-6 xl:grid-cols-[1.4fr_.6fr]">
            <div>
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.17em] text-[#9298aa]">
                    Your to-do list
                  </p>
                  <h2 className="font-display mt-1 text-2xl font-extrabold">
                    Small wins for today
                  </h2>
                </div>
                <span className="text-xs font-bold text-[#8a91a5]">
                  {data.assignments.filter((item) => item.status !== 'completed').length ||
                    data.curricula.length}{' '}
                  to go
                </span>
              </div>
              <div className="mt-4 space-y-3">
                {data.curricula.slice(0, 3).map((curriculum, index) => (
                  <button
                    className="flex w-full items-center gap-4 rounded-[20px] border border-[#e4e7ed] bg-white p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg"
                    key={curriculum.id}
                    onClick={() => setQuiz(curriculum)}
                  >
                    <span
                      className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-xl ${index % 2 ? 'bg-[#dff5f2]' : 'bg-[#f5d5d3]'}`}
                    >
                      {index % 2 ? '🧠' : '🤓'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <strong className="block truncate text-sm">{curriculum.title}</strong>
                      <span className="text-xs text-[#8990a4]">
                        {curriculum.estimatedMinutes} min · {curriculum.difficulty}
                      </span>
                    </div>
                    <span className="grid h-9 w-9 place-items-center rounded-full border border-[#dfe2e9]">
                      →
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-[24px] bg-[#f1d2d0] p-6">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.17em] text-[#9e4a52]">
                Weekly pulse
              </span>
              <div className="font-display mt-4 text-5xl font-extrabold tracking-[-0.06em]">
                {average}%
              </div>
              <p className="mt-2 text-sm font-bold text-[#76545d]">average score</p>
              <div className="mt-7 flex gap-2">
                {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                  <span
                    className={`h-9 flex-1 rounded-full ${day <= Math.min(7, data.attempts.length + 1) ? 'bg-[#17204f]' : 'bg-white/55'}`}
                    key={day}
                  />
                ))}
              </div>
              <p className="mt-4 text-xs leading-5 text-[#76545d]">
                Keep showing up. Your streak has excellent main-character energy.
              </p>
            </div>
          </section>
        </>
      )}
      {section === 'challenges' && (
        <section>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#d77880]">
            Challenge arcade
          </p>
          <h1 className="font-display mt-2 text-4xl font-extrabold tracking-[-0.05em]">
            Pick your next brain quest.
          </h1>
          <p className="mt-2 text-sm text-[#778097]">
            Quick, interactive, and just strange enough to be memorable.
          </p>
          <div className="mt-7 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {data.curricula.map((curriculum) => (
              <CurriculumCard
                curriculum={curriculum}
                key={curriculum.id}
                onPlay={() => setQuiz(curriculum)}
              />
            ))}
          </div>
        </section>
      )}
      {section === 'progress' && <ProgressView attempts={data.attempts} users={[user]} />}
      {section === 'profile' && (
        <section className="mx-auto max-w-3xl">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#d77880]">
            Your profile
          </p>
          <h1 className="font-display mt-2 text-4xl font-extrabold tracking-[-0.05em]">
            Make it feel like you.
          </h1>
          <div className="mt-7 rounded-[28px] border border-[#e2e5eb] bg-white p-6 sm:p-8">
            <div className="flex flex-col gap-7 sm:flex-row sm:items-center">
              <span className="grid h-28 w-28 place-items-center rounded-[26px] bg-[#f1d2d0] text-6xl">
                {avatars[profileAvatar]}
              </span>
              <div>
                <h2 className="font-display text-2xl font-extrabold">{user.name}</h2>
                <p className="mt-1 text-sm text-[#7f879b]">{user.email}</p>
                <span className="mt-3 inline-flex rounded-full bg-[#e3f6f1] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#247b6f]">
                  {user.role}
                </span>
              </div>
            </div>
            <div className="mt-8 border-t border-[#e8eaf0] pt-7">
              <span className="text-xs font-extrabold">Choose an avatar</span>
              <div className="mt-3 flex flex-wrap gap-3">
                {Object.entries(avatars).map(([key, value]) => (
                  <button
                    className={`grid h-14 w-14 place-items-center rounded-2xl text-2xl transition ${profileAvatar === key ? 'bg-[#17204f] ring-4 ring-[#17204f]/10' : 'bg-[#f1f2f5]'}`}
                    onClick={() => setProfileAvatar(key as NonNullable<User['avatar']>)}
                    key={key}
                  >
                    {value}
                  </button>
                ))}
              </div>
              <label className="mt-6 block">
                <span className="mb-2 block text-xs font-extrabold">Status</span>
                <input
                  className="w-full rounded-2xl border border-[#dfe2e9] px-4 py-3 text-sm outline-none focus:border-[#17204f]"
                  value={statusMessage}
                  onChange={(event) => setStatusMessage(event.target.value)}
                  placeholder="Learning something new today…"
                />
              </label>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  className="rounded-2xl bg-[#17204f] px-6 py-3 text-sm font-extrabold text-white disabled:opacity-50"
                  disabled={isPending}
                  onClick={() =>
                    startTransition(async () => {
                      const result = await updateProfileAction({
                        avatar: profileAvatar,
                        statusMessage,
                      })
                      if (result.ok) router.refresh()
                    })
                  }
                >
                  Save profile
                </button>
                <button
                  className="rounded-2xl border border-[#d9dce5] px-6 py-3 text-sm font-extrabold text-[#a64d56]"
                  onClick={() =>
                    startTransition(async () => {
                      await logoutAction()
                      router.push('/')
                      router.refresh()
                    })
                  }
                >
                  Log out
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
      {quiz && (
        <Quiz
          curriculum={quiz}
          onClose={() => {
            setQuiz(null)
            router.refresh()
          }}
        />
      )}
      <WorkspaceShell user={user} section={section} setSection={setSection} />
    </>
  )
}

function WorkspaceShell({
  user,
  section,
  setSection,
}: {
  user: User
  section: string
  setSection: (section: string) => void
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const nav = navByRole[user.role]
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[220px] flex-col bg-[#17204f] px-5 py-7 text-white lg:flex">
        <div className="rounded-[20px] bg-[#f8f8f3] px-4 py-3">
          <BrainBrand />
        </div>
        <div className="mt-10 flex-1 space-y-2">
          {nav.map(([key, label, icon]) => (
            <button
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition ${section === key ? 'bg-white/10 text-white' : 'text-white/48 hover:bg-white/6 hover:text-white'}`}
              onClick={() => setSection(key)}
              key={key}
            >
              <Icon name={icon} />
              {label}
            </button>
          ))}
        </div>
        <div className="rounded-2xl border border-white/10 p-3">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#f1d2d0] text-xl">
              {avatars[user.avatar ?? 'panda']}
            </span>
            <div className="min-w-0 flex-1">
              <strong className="block truncate text-xs">{user.name}</strong>
              <span className="text-[10px] capitalize text-white/40">{user.role}</span>
            </div>
          </div>
          <button
            className="mt-3 w-full rounded-lg bg-white/7 py-2 text-[10px] font-bold text-white/55 hover:text-white"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await logoutAction()
                router.push('/')
                router.refresh()
              })
            }
          >
            Log out
          </button>
        </div>
      </aside>
      <nav className="fixed bottom-3 left-3 right-3 z-40 flex h-[70px] items-center justify-around rounded-[22px] bg-[#17204f] px-2 shadow-2xl lg:hidden">
        {nav.map(([key, label, icon]) => (
          <button
            className={`flex min-w-14 flex-col items-center gap-1 text-[9px] font-bold ${section === key ? 'text-[#8ee5df]' : 'text-white/45'}`}
            onClick={() => setSection(key)}
            key={key}
          >
            <Icon name={icon} />
            {label}
          </button>
        ))}
      </nav>
    </>
  )
}

export function Workspace({ user, data }: { user: User; data: WorkspaceData }) {
  return (
    <div className="min-h-screen bg-[#f6f7f9] text-[#17204f]">
      <main className="min-h-screen px-4 pb-28 pt-5 sm:px-7 lg:ml-[220px] lg:px-9 lg:pb-12 lg:pt-8 xl:px-12">
        <header className="mb-7 flex items-center justify-between lg:justify-end">
          <div className="lg:hidden">
            <BrainBrand />
          </div>
          <div className="flex items-center gap-3 rounded-full bg-white py-2 pl-2 pr-4 shadow-sm">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#f1d2d0] text-xl">
              {avatars[user.avatar ?? 'panda']}
            </span>
            <div className="hidden sm:block">
              <strong className="block text-xs">{user.name}</strong>
              <span className="block text-[9px] font-bold uppercase tracking-wider text-[#9298a9]">
                {user.role}
              </span>
            </div>
          </div>
        </header>
        {user.role === 'trainer' ? (
          <TrainerWorkspace user={user} data={data} />
        ) : (
          <TraineeWorkspace user={user} data={data} />
        )}
      </main>
    </div>
  )
}
