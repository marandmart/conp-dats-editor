import React from 'react'
import { useFormikContext } from 'formik'
import FormToDats from '../model/formToDats'

export function cloneFormValues(value) {
  if (value instanceof Date) return new Date(value.getTime())
  if (Array.isArray(value)) return value.map(cloneFormValues)
  if (value && typeof value === 'object') {
    return Object.keys(value).reduce((copy, key) => {
      copy[key] = cloneFormValues(value[key])
      return copy
    }, {})
  }
  return value
}

export function toDatsJson(values) {
  return new FormToDats(cloneFormValues(values)).getJson()
}

export function useInitialDats(initialDats, onDatsReceived) {
  const onDatsReceivedRef = React.useRef(onDatsReceived)
  onDatsReceivedRef.current = onDatsReceived

  React.useEffect(() => {
    if (initialDats && Object.keys(initialDats).length > 0) {
      onDatsReceivedRef.current(initialDats)
    }
  }, [initialDats])
}

export function useHostIntegration({
  activeStep,
  steps,
  postDatsSteps,
  valuesState,
  isExperiment,
  onBlur,
  onSaveDraft,
  onPublish,
  datsGetterRef
}) {
  const [isConfirmed, setIsConfirmed] = React.useState(false)
  const hasReachedFinalStep = activeStep === steps.length - 1
  const latestValuesRef = React.useRef(valuesState)
  const onBlurRef = React.useRef(onBlur)
  const blurTimerRef = React.useRef(null)
  onBlurRef.current = onBlur

  const initialValues = React.useMemo(
    () => ({ ...valuesState, isExperiment }),
    [valuesState, isExperiment]
  )

  const resetConfirmed = React.useCallback(() => setIsConfirmed(false), [])

  React.useEffect(() => {
    if (!datsGetterRef) return undefined
    datsGetterRef.current = () => toDatsJson(latestValuesRef.current)
    return () => {
      datsGetterRef.current = null
    }
  }, [datsGetterRef])

  React.useEffect(() => {
    if (activeStep < steps.length - postDatsSteps) {
      setIsConfirmed(false)
    }
  }, [activeStep, steps.length, postDatsSteps])

  React.useEffect(() => {
    return () => {
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current)
    }
  }, [])

  const handleFormBlur = () => {
    if (!onBlurRef.current) return
    if (blurTimerRef.current) clearTimeout(blurTimerRef.current)
    blurTimerRef.current = setTimeout(() => {
      blurTimerRef.current = null
      if (!onBlurRef.current) return
      try {
        onBlurRef.current(toDatsJson(latestValuesRef.current))
      } catch (err) {
        console.error('Failed to serialize DATS on blur:', err)
      }
    }, 0)
  }

  const handleSaveDraft = (values, fallbackDownload) => {
    if (onSaveDraft) {
      onSaveDraft(toDatsJson(values))
    } else {
      fallbackDownload(values)
    }
  }

  const handleConfirmedSubmit = (datsJson) => {
    if (onSaveDraft) {
      onSaveDraft(datsJson)
    }
    setIsConfirmed(true)
  }

  const getPublishHandler = (values, dats) =>
    onPublish
      ? (resolvedDats) => onPublish(resolvedDats || dats || toDatsJson(values))
      : undefined

  return {
    isConfirmed,
    hasReachedFinalStep,
    latestValuesRef,
    initialValues,
    resetConfirmed,
    handleFormBlur,
    handleSaveDraft,
    handleConfirmedSubmit,
    getPublishHandler
  }
}

export function FormStatusObserver({
  activeStep,
  totalSteps,
  isConfirmed,
  hasReachedFinalStep,
  onFormStatusChange,
  onResetConfirmed
}) {
  const { errors, values } = useFormikContext()
  const onFormStatusChangeRef = React.useRef(onFormStatusChange)
  const confirmedValuesRef = React.useRef(null)

  const isValid = Object.keys(errors).length === 0
  const isReadyToPublish = isConfirmed && hasReachedFinalStep && isValid
  onFormStatusChangeRef.current = onFormStatusChange

  React.useEffect(() => {
    if (!isConfirmed) {
      confirmedValuesRef.current = null
      return
    }
    if (confirmedValuesRef.current === null) {
      confirmedValuesRef.current = values
    } else if (confirmedValuesRef.current !== values) {
      confirmedValuesRef.current = null
      onResetConfirmed()
    }
  }, [isConfirmed, values, onResetConfirmed])

  React.useEffect(() => {
    if (onFormStatusChangeRef.current) {
      onFormStatusChangeRef.current({
        activeStep,
        totalSteps,
        isConfirmed,
        isValid,
        hasReachedFinalStep,
        isReadyToPublish
      })
    }
  }, [
    activeStep,
    totalSteps,
    isConfirmed,
    isValid,
    hasReachedFinalStep,
    isReadyToPublish
  ])

  return null
}
