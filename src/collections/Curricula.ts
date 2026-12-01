import type { CollectionConfig } from 'payload'
import { isAppUser, isTrainerUser, trainerOnly } from '@/access/app'

export const Curricula: CollectionConfig = {
  slug: 'curricula',
  access: {
    create: trainerOnly,
    delete: trainerOnly,
    read: ({ req }) => {
      if (isTrainerUser(req.user)) return true
      if (!isAppUser(req.user)) return false
      return { status: { equals: 'active' } }
    },
    update: trainerOnly,
  },
  admin: {
    group: 'Learning',
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'difficulty', 'status', 'updatedAt'],
  },
  fields: [
    { name: 'title', type: 'text', required: true, maxLength: 120 },
    { name: 'summary', type: 'textarea', required: true, maxLength: 400 },
    {
      name: 'category',
      type: 'select',
      required: true,
      defaultValue: 'knowledge',
      options: ['onboarding', 'compliance', 'product', 'leadership', 'knowledge'],
    },
    {
      name: 'difficulty',
      type: 'select',
      required: true,
      defaultValue: 'starter',
      options: ['starter', 'skilled', 'expert'],
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: ['draft', 'review', 'active', 'archived'],
      admin: { position: 'sidebar' },
    },
    {
      name: 'estimatedMinutes',
      type: 'number',
      required: true,
      defaultValue: 8,
      min: 1,
      max: 180,
      admin: { position: 'sidebar' },
    },
    {
      name: 'cohorts',
      type: 'relationship',
      relationTo: 'cohorts',
      hasMany: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar', readOnly: true },
      hooks: {
        beforeChange: [
          ({ req, operation, value }) =>
            operation === 'create' && isTrainerUser(req.user) ? req.user.id : value,
        ],
      },
    },
    {
      name: 'modules',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        { name: 'title', type: 'text', required: true, maxLength: 120 },
        { name: 'intro', type: 'textarea', maxLength: 500 },
        {
          name: 'questions',
          type: 'array',
          required: true,
          minRows: 1,
          fields: [
            { name: 'prompt', type: 'textarea', required: true, maxLength: 500 },
            {
              name: 'answers',
              type: 'array',
              required: true,
              minRows: 2,
              maxRows: 6,
              fields: [
                { name: 'text', type: 'text', required: true, maxLength: 240 },
                {
                  name: 'isCorrect',
                  type: 'checkbox',
                  defaultValue: false,
                  access: {
                    read: ({ req }) => isTrainerUser(req.user),
                  },
                },
              ],
            },
            { name: 'correctFeedback', type: 'text', maxLength: 180 },
            { name: 'wrongFeedback', type: 'text', maxLength: 180 },
          ],
        },
      ],
    },
  ],
  hooks: {
    beforeValidate: [
      ({ data }) => {
        const modules = Array.isArray(data?.modules) ? data.modules : []
        for (const module of modules) {
          const questions = Array.isArray(module?.questions) ? module.questions : []
          for (const question of questions) {
            const answers = Array.isArray(question?.answers) ? question.answers : []
            if (!answers.some((answer: { isCorrect?: boolean }) => answer.isCorrect)) {
              throw new Error('Every question needs at least one correct answer.')
            }
          }
        }
        return data
      },
    ],
  },
  versions: true,
}
