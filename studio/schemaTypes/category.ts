import {defineField, defineType} from 'sanity'

export const category = defineType({
  name: 'category',
  title: 'Category',
  type: 'document',
  fields: [
    defineField({name: 'title', title: 'Name', type: 'string', validation: (rule) => rule.required()}),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {source: 'title', maxLength: 64},
      validation: (rule) => rule.required(),
    }),
    defineField({name: 'description', title: 'Description', type: 'text', rows: 3}),
    defineField({name: 'order', title: 'Display order', type: 'number', initialValue: 0}),
    defineField({name: 'isActive', title: 'Show in navigation', type: 'boolean', initialValue: true}),
  ],
  preview: {select: {title: 'title', subtitle: 'slug.current'}},
})
