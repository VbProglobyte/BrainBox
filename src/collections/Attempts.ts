import type { CollectionConfig } from 'payload'
import { appUserOnly, isAppUser, ownDocuments, trainerOnly } from '@/access/app'

export const Attempts: CollectionConfig = {
  slug: 'attempts',
  access: {
    create: appUserOnly,
    delete: trainerOnly,
    read: ownDocuments('trainee'),
    update: () => false,
  },
  admin: {
    group: 'Reporting',
    useAsTitle: 'reaction',
    defaultColumns: ['trainee', 'curriculum', 'score', 'createdAt'],
  },
  hooks: {
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (operation !== 'create' || !data || !isAppUser(req.user)) return data

        const curriculumID =
          typeof data.curriculum === 'object' ? data.curriculum?.id : data.curriculum
        if (!curriculumID) throw new Error('Choose a curriculum before submitting an attempt.')
        const curriculum = await req.payload.findByID({
          collection: 'curricula',
          id: curriculumID,
          depth: 0,
          overrideAccess: true,
          req,
        })
        if (req.user.role !== 'trainer' && curriculum.status !== 'active') {
          throw new Error('This challenge is not currently available.')
        }

        const questions = (curriculum.modules ?? []).flatMap((module) => module.questions ?? [])
        const submitted = Array.isArray(data.selectedAnswers) ? data.selectedAnswers : []
        let correctCount = 0

        for (const question of questions) {
          const picked = submitted.find(
            (answer: { questionId?: string }) => answer.questionId === question.id,
          )
          const correct = (question.answers ?? []).some(
            (answer) => answer.id === picked?.answerId && answer.isCorrect,
          )
          if (correct) correctCount += 1
        }

        const totalQuestions = questions.length
        const score = totalQuestions ? Math.round((correctCount / totalQuestions) * 100) : 0

        return {
          ...data,
          trainee: req.user.id,
          correctCount,
          totalQuestions,
          score,
          reaction:
            score >= 90
              ? 'Brain on fire'
              : score >= 70
                ? 'Sharp thinking'
                : score >= 50
                  ? 'Good momentum'
                  : 'Plot twist',
        }
      },
    ],
  },
  fields: [
    {
      name: 'trainee',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      access: { create: () => false, update: () => false },
    },
    { name: 'curriculum', type: 'relationship', relationTo: 'curricula', required: true },
    {
      name: 'selectedAnswers',
      type: 'array',
      required: true,
      fields: [
        { name: 'questionId', type: 'text', required: true },
        { name: 'answerId', type: 'text', required: true },
      ],
    },
    {
      name: 'score',
      type: 'number',
      min: 0,
      max: 100,
      access: { create: () => false, update: () => false },
    },
    {
      name: 'correctCount',
      type: 'number',
      min: 0,
      access: { create: () => false, update: () => false },
    },
    {
      name: 'totalQuestions',
      type: 'number',
      min: 0,
      access: { create: () => false, update: () => false },
    },
    {
      name: 'reaction',
      type: 'text',
      access: { create: () => false, update: () => false },
    },
  ],
  versions: false,
}
