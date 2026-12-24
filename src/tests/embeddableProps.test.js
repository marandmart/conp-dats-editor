import React from 'react'
import * as yup from 'yup'
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor
} from '@testing-library/react'
import '@testing-library/jest-dom/extend-expect'
import { DatsEditorForm } from '..'
import FormToDats from '../model/formToDats'
import DatsToForm from '../model/datsToForm'
import { defaultDatsValues } from '../model/datsSpec'
import { defaultSchema } from './schemas/defaultSchema'

const sampleDats = {
  title: 'Hydrated Dataset Title',
  description: 'Hydrated dataset description',
  version: '1.2',
  privacy: 'open',
  creators: [{ name: 'Hydrated Org' }],
  types: [{ information: { value: 'MRI' } }],
  licenses: [{ name: 'CC BY' }],
  keywords: [{ value: 'neuro' }],
  distributions: [
    {
      formats: ['NIfTI'],
      size: 10,
      unit: { value: 'GB' },
      access: {
        landingPage: 'https://example.org/dataset',
        authorizations: [{ value: 'public' }]
      }
    }
  ],
  extraProperties: [
    { category: 'files', values: [{ value: '42' }] },
    { category: 'CONP_status', values: [{ value: 'CONP' }] },
    { category: 'contact', values: [{ value: 'Jane Doe, jane@example.org' }] }
  ]
}

describe('DatsEditorForm embeddable props', () => {
  beforeEach(() => {
    window.scrollTo = jest.fn()
  })

  afterEach(() => {
    jest.useRealTimers()
    cleanup()
    jest.restoreAllMocks()
  })

  it('omits CssBaseline when disableCssBaseline is true and includes it by default', () => {
    const { unmount } = render(
      <DatsEditorForm validationSchema={defaultSchema} />
    )
    expect(
      document.querySelector('style[data-meta="MuiCssBaseline"]')
    ).not.toBeNull()
    unmount()

    render(
      <DatsEditorForm disableCssBaseline validationSchema={defaultSchema} />
    )
    expect(
      document.querySelector('style[data-meta="MuiCssBaseline"]')
    ).toBeNull()
  })

  it('hydrates form fields when initialDats is provided', async () => {
    render(
      <DatsEditorForm
        initialDats={sampleDats}
        validationSchema={defaultSchema}
      />
    )

    const titleInput = await screen.findByTestId('title')
    const descriptionInput = await screen.findByTestId('description')
    const versionInput = await screen.findByTestId('version')

    await waitFor(() => {
      expect(titleInput.value).toBe('Hydrated Dataset Title')
      expect(descriptionInput.value).toBe('Hydrated dataset description')
      expect(versionInput.value).toBe('1.2')
    })
  })

  it('calls onSaveDraft with generated DATS JSON instead of downloading a file', async () => {
    const onSaveDraft = jest.fn()
    const createObjectURL = jest.fn(() => 'blob:mock')
    URL.createObjectURL = createObjectURL

    render(
      <DatsEditorForm
        onSaveDraft={onSaveDraft}
        validationSchema={defaultSchema}
      />
    )

    const titleInput = await screen.findByTestId('title')
    fireEvent.change(titleInput, { target: { value: 'Draft Dataset' } })

    const saveDraftButton = await screen.findByText('Save a draft')
    fireEvent.click(saveDraftButton)

    expect(onSaveDraft).toHaveBeenCalledTimes(1)
    expect(onSaveDraft).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Draft Dataset' })
    )
    expect(createObjectURL).not.toHaveBeenCalled()
  })

  it('falls back to browser download when onSaveDraft is omitted', async () => {
    const createObjectURL = jest.fn(() => 'blob:mock')
    URL.createObjectURL = createObjectURL
    const clickSpy = jest
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})

    render(<DatsEditorForm validationSchema={defaultSchema} />)

    const titleInput = await screen.findByTestId('title')
    fireEvent.change(titleInput, { target: { value: 'Download Dataset' } })

    const saveDraftButton = await screen.findByText('Save a draft')
    fireEvent.click(saveDraftButton)

    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(clickSpy).toHaveBeenCalledTimes(1)
  })

  it('renders and triggers Publish on final steps when onPublish is provided and hides it when omitted', async () => {
    const onPublish = jest.fn()

    const { unmount } = render(
      <DatsEditorForm
        initialActiveStep={4}
        initialDats={sampleDats}
        validationSchema={defaultSchema}
      />
    )
    expect(screen.queryByText('Publish')).toBeNull()
    unmount()

    const { unmount: unmountReview } = render(
      <DatsEditorForm
        initialActiveStep={3}
        initialDats={sampleDats}
        onPublish={onPublish}
        validationSchema={defaultSchema}
      />
    )
    const reviewPublishBtn = await screen.findByText('Publish')
    fireEvent.click(reviewPublishBtn)
    expect(onPublish).toHaveBeenCalledTimes(1)
    expect(onPublish).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Hydrated Dataset Title' })
    )
    unmountReview()

    onPublish.mockClear()
    render(
      <DatsEditorForm
        initialActiveStep={4}
        initialDats={sampleDats}
        onPublish={onPublish}
        validationSchema={defaultSchema}
      />
    )
    const readmePublishBtn = await screen.findByText('Publish')
    fireEvent.click(readmePublishBtn)
    expect(onPublish).toHaveBeenCalledTimes(1)
    expect(onPublish).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Hydrated Dataset Title' })
    )
  })

  it('hydrates initialReadme and notifies onReadmeChange in ReadmeEditor', async () => {
    const onReadmeChange = jest.fn()

    render(
      <DatsEditorForm
        initialActiveStep={4}
        initialReadme='# Existing Host README'
        onReadmeChange={onReadmeChange}
        validationSchema={defaultSchema}
      />
    )

    const editor = await screen.findByTestId('readme-editor')
    expect(editor.value).toBe('# Existing Host README')

    fireEvent.change(editor, { target: { value: '# Updated README' } })
    expect(onReadmeChange).toHaveBeenCalledWith('# Updated README')
  })

  it('hides Save a draft button when hideSaveDraftButton is true and shows it by default', () => {
    const { unmount } = render(
      <DatsEditorForm validationSchema={defaultSchema} />
    )
    expect(screen.getByText('Save a draft')).toBeInTheDocument()
    unmount()

    render(
      <DatsEditorForm hideSaveDraftButton validationSchema={defaultSchema} />
    )
    expect(screen.queryByText('Save a draft')).toBeNull()
  })

  it('exposes latest converted DATS JSON immediately via datsGetterRef', async () => {
    const datsGetterRef = React.createRef()

    const { unmount } = render(
      <DatsEditorForm
        datsGetterRef={datsGetterRef}
        validationSchema={defaultSchema}
      />
    )

    const titleInput = screen.getByTestId('title')
    await act(async () => {
      fireEvent.change(titleInput, { target: { value: 'Immediate Sync Title' } })
    })

    expect(typeof datsGetterRef.current).toBe('function')
    expect(datsGetterRef.current()).toEqual(
      expect.objectContaining({ title: 'Immediate Sync Title' })
    )

    unmount()
    expect(datsGetterRef.current).toBeNull()
  })

  it('fires onBlur with converted DATS JSON when a field loses focus', async () => {
    const onBlur = jest.fn()

    render(<DatsEditorForm onBlur={onBlur} validationSchema={defaultSchema} />)

    const titleInput = await screen.findByTestId('title')
    fireEvent.change(titleInput, { target: { value: 'Blur Saved Title' } })
    fireEvent.blur(titleInput)

    await waitFor(() => {
      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Blur Saved Title' })
      )
    })
  })

  it('hides uploader when hideUploader is true and shows it by default', () => {
    const { unmount } = render(
      <DatsEditorForm validationSchema={defaultSchema} />
    )
    expect(
      screen.getByText('Upload your DATS.json file here')
    ).toBeInTheDocument()
    unmount()

    render(<DatsEditorForm hideUploader validationSchema={defaultSchema} />)
    expect(screen.queryByText('Upload your DATS.json file here')).toBeNull()
  })
})

describe('partial-draft FormToDats and DatsToForm round-trip', () => {
  it('FormToDats skips incomplete/null/invalid dates without throwing and formats valid dates', () => {
    const values = JSON.parse(JSON.stringify(defaultDatsValues))
    values.dates = [
      { date: null, description: 'creation' },
      { date: '', description: '' },
      { date: new Date('invalid'), description: 'bad' },
      { date: '2024-06-15', description: 'Release Date' },
      { date: new Date(2025, 0, 10), description: 'Update' }
    ]

    const dats = new FormToDats(values).getJson()
    expect(dats.dates).toEqual([
      { date: '2024-06-15 00:00:00', type: { value: 'release date' } },
      { date: '2025-01-10 00:00:00', type: { value: 'update' } }
    ])
  })

  it('round-trips an empty/partial draft cleanly without phantom defaults or undefined strings', () => {
    const partial = JSON.parse(JSON.stringify(defaultDatsValues))
    partial.title = 'Partial Draft'

    const firstDats = new FormToDats(partial).getJson()
    const serialized = JSON.parse(JSON.stringify(firstDats))

    expect(
      serialized.extraProperties.find((p) => p.category === 'contact')
    ).toBeUndefined()
    expect(JSON.stringify(serialized)).not.toContain('undefined, undefined')

    const reloadedForm = new DatsToForm(serialized).getJson()
    expect(reloadedForm.contact).toEqual({ name: '', email: '' })
    expect(reloadedForm.access.landingPage).toBe('')

    const secondDats = new FormToDats(
      JSON.parse(JSON.stringify(reloadedForm))
    ).getJson()
    expect(secondDats.distributions[0].access.landingPage).toBe('')
    expect(
      secondDats.extraProperties.find((p) => p.category === 'contact')
    ).toBeUndefined()
    expect(JSON.stringify(secondDats)).not.toContain('undefined, undefined')
  })

  it('DatsToForm handles empty/null dates and primaryPublications dates safely', () => {
    const datsWithEmptyDates = {
      title: 'Dates Draft',
      dates: [{ date: null, type: { value: '' } }, { date: '' }],
      primaryPublications: [
        {
          title: 'Paper',
          authors: [],
          dates: [{ date: null }, { date: '' }, { date: '2023-05-01' }],
          identifier: { identifier: '', identifierSource: '' }
        }
      ]
    }

    const form = new DatsToForm(datsWithEmptyDates).getJson()
    expect(form.dates[0].date).toBeNull()
    expect(form.dates[1].date).toBeNull()
    expect(form.primaryPublications[0].dates).toEqual([
      { date: '' },
      { date: '' },
      { date: '2023' }
    ])
  })
})

describe('DatsEditorForm onFormStatusChange', () => {
  const simpleSchema = yup.object({
    title: yup.string().required('title is required')
  })

  beforeEach(() => {
    window.scrollTo = jest.fn()
  })

  afterEach(() => {
    cleanup()
    jest.restoreAllMocks()
  })

  it('reports isReadyToPublish as false on initial render and intermediate steps, and true only after confirming and reaching the final step', async () => {
    const onFormStatusChange = jest.fn()

    render(
      <DatsEditorForm
        initialActiveStep={2}
        initialDats={sampleDats}
        onFormStatusChange={onFormStatusChange}
        validationSchema={simpleSchema}
      />
    )

    await waitFor(() => {
      expect(onFormStatusChange).toHaveBeenLastCalledWith({
        activeStep: 2,
        totalSteps: 5,
        isConfirmed: false,
        isValid: true,
        hasReachedFinalStep: false,
        isReadyToPublish: false
      })
    })

    // Confirm on step 2 advances to step 3 (Review & Download): confirmed, but not yet on final step
    fireEvent.click(screen.getByText('Confirm'))

    await waitFor(() => {
      expect(onFormStatusChange).toHaveBeenLastCalledWith({
        activeStep: 3,
        totalSteps: 5,
        isConfirmed: true,
        isValid: true,
        hasReachedFinalStep: false,
        isReadyToPublish: false
      })
    })

    // Next on step 3 advances to step 4 (Readme Editor): now ready to publish
    fireEvent.click(screen.getByText('Next'))

    await waitFor(() => {
      expect(onFormStatusChange).toHaveBeenLastCalledWith({
        activeStep: 4,
        totalSteps: 5,
        isConfirmed: true,
        isValid: true,
        hasReachedFinalStep: true,
        isReadyToPublish: true
      })
    })
  })

  it('keeps isReadyToPublish false when confirming an invalid form or jumping to the final step unconfirmed', async () => {
    const onFormStatusChange = jest.fn()

    const { unmount } = render(
      <DatsEditorForm
        initialActiveStep={2}
        onFormStatusChange={onFormStatusChange}
        validationSchema={simpleSchema}
      />
    )

    fireEvent.click(screen.getByText('Confirm'))

    await waitFor(() => {
      const lastStatus =
        onFormStatusChange.mock.calls[
          onFormStatusChange.mock.calls.length - 1
        ][0]
      expect(lastStatus.isConfirmed).toBe(false)
      expect(lastStatus.isValid).toBe(false)
      expect(lastStatus.isReadyToPublish).toBe(false)
    })
    unmount()

    onFormStatusChange.mockClear()
    render(
      <DatsEditorForm
        initialActiveStep={4}
        initialDats={sampleDats}
        onFormStatusChange={onFormStatusChange}
        validationSchema={simpleSchema}
      />
    )

    await waitFor(() => {
      expect(onFormStatusChange).toHaveBeenLastCalledWith({
        activeStep: 4,
        totalSteps: 5,
        isConfirmed: false,
        isValid: true,
        hasReachedFinalStep: true,
        isReadyToPublish: false
      })
    })
  })

  it('resets isReadyToPublish to false on Edit/Back, Start a new record (Clear), and Dataset/Experiment switch', async () => {
    const onFormStatusChange = jest.fn()

    render(
      <DatsEditorForm
        initialActiveStep={2}
        initialDats={sampleDats}
        onFormStatusChange={onFormStatusChange}
        validationSchema={simpleSchema}
      />
    )

    // Confirm -> step 3 -> Next -> step 4 (isReadyToPublish: true)
    fireEvent.click(screen.getByText('Confirm'))
    await waitFor(() => {
      expect(onFormStatusChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ activeStep: 3, isConfirmed: true })
      )
    })

    fireEvent.click(screen.getByText('Next'))
    await waitFor(() => {
      expect(onFormStatusChange).toHaveBeenLastCalledWith(
        expect.objectContaining({
          activeStep: 4,
          isConfirmed: true,
          hasReachedFinalStep: true,
          isReadyToPublish: true
        })
      )
    })

    // Click Edit -> step 3: isReadyToPublish resets to false
    fireEvent.click(screen.getByText('Edit'))
    await waitFor(() => {
      expect(onFormStatusChange).toHaveBeenLastCalledWith(
        expect.objectContaining({
          activeStep: 3,
          hasReachedFinalStep: false,
          isReadyToPublish: false
        })
      )
    })

    // Click Back -> step 2 (editable form step): isConfirmed resets to false
    fireEvent.click(screen.getByText('Back'))
    await waitFor(() => {
      expect(onFormStatusChange).toHaveBeenLastCalledWith(
        expect.objectContaining({
          activeStep: 2,
          isConfirmed: false,
          hasReachedFinalStep: false,
          isReadyToPublish: false
        })
      )
    })

    // Re-confirm -> step 3 -> Next -> step 4, then click Start a new record (handleClear)
    fireEvent.click(screen.getByText('Confirm'))
    await waitFor(() => {
      expect(onFormStatusChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ activeStep: 3, isConfirmed: true })
      )
    })
    fireEvent.click(screen.getByText('Next'))
    await waitFor(() => {
      expect(onFormStatusChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ activeStep: 4, isReadyToPublish: true })
      )
    })

    fireEvent.click(screen.getByText('Start a new record'))
    await waitFor(() => {
      expect(onFormStatusChange).toHaveBeenLastCalledWith(
        expect.objectContaining({
          activeStep: 0,
          isConfirmed: false,
          hasReachedFinalStep: false,
          isReadyToPublish: false
        })
      )
    })

    // Switch Dataset -> Experiment via radio group
    fireEvent.click(screen.getByLabelText('Experiment'))
    await waitFor(() => {
      expect(onFormStatusChange).toHaveBeenLastCalledWith(
        expect.objectContaining({
          activeStep: 0,
          totalSteps: 6,
          isConfirmed: false,
          hasReachedFinalStep: false,
          isReadyToPublish: false
        })
      )
    })
  })
})
