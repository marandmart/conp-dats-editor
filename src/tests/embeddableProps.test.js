import React from 'react'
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

  it('fires onChange after edits with debounce', async () => {
    jest.useFakeTimers()
    const onChange = jest.fn()

    render(
      <DatsEditorForm onChange={onChange} validationSchema={defaultSchema} />
    )

    const titleInput = screen.getByTestId('title')

    await act(async () => {
      fireEvent.change(titleInput, { target: { value: 'Auto Saved Title' } })
    })

    act(() => {
      jest.advanceTimersByTime(1000)
    })
    expect(onChange).not.toHaveBeenCalled()

    act(() => {
      jest.advanceTimersByTime(600)
    })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Auto Saved Title' })
    )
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

  it('exposes latest converted DATS JSON immediately via datsGetterRef without waiting for debounce', async () => {
    jest.useFakeTimers()
    const onChange = jest.fn()
    const datsGetterRef = React.createRef()

    const { unmount } = render(
      <DatsEditorForm
        datsGetterRef={datsGetterRef}
        onChange={onChange}
        validationSchema={defaultSchema}
      />
    )

    const titleInput = screen.getByTestId('title')
    await act(async () => {
      fireEvent.change(titleInput, { target: { value: 'Immediate Sync Title' } })
    })

    expect(onChange).not.toHaveBeenCalled()
    expect(typeof datsGetterRef.current).toBe('function')
    expect(datsGetterRef.current()).toEqual(
      expect.objectContaining({ title: 'Immediate Sync Title' })
    )

    unmount()
    expect(datsGetterRef.current).toBeNull()
  })
})
