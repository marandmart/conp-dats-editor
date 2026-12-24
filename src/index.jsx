/* eslint max-lines: "off" */

import React from 'react'
import { Formik, Form, useFormikContext } from 'formik'
import {
  Grid,
  Stepper,
  Step,
  StepLabel,
  Button,
  CircularProgress
} from '@material-ui/core'

import CssBaseline from '@material-ui/core/CssBaseline'
import Switch from '@material-ui/core/Switch'
import Paper from '@material-ui/core/Paper'
import Typography from '@material-ui/core/Typography'
import { makeStyles } from '@material-ui/core/styles'
import Radio from '@material-ui/core/Radio';
import RadioGroup from '@material-ui/core/RadioGroup';
import FormControlLabel from '@material-ui/core/FormControlLabel';
import FormControl from '@material-ui/core/FormControl';

import DatsErrors from './components/DatsErrors/DatsErrors'
import DatsUploader from './components/DatsUploader/DatsUploader'
import GeneralForm from './components/forms/GeneralForm/GeneralForm'
import DistributionForm from './components/forms/DistributionForm/DistributionForm'
import ExperimentsForm from './components/forms/ExperimentsForm/ExperimentsForm'
import ExtraPropertiesForm from './components/forms/ExtraPropertiesForm/ExtraPropertiesForm'
import {
  ReadmeEditor,
  genDefaultReadme
} from './components/forms/ReadmeEditor/ReadmeEditor'
import CreateDatsSuccess from './components/CreateDatsSuccess/CreateDatsSuccess'
import FormToDats from './model/formToDats'
import DatsToForm from './model/datsToForm'
import {
  defaultDatsValidationSchema,
  defaultDatsValues
} from './model/datsSpec'

const useStyles = makeStyles((theme) => ({
  appBar: {
    position: 'relative'
  },
  layout: {
    width: 'auto',
    marginLeft: theme.spacing(2),
    marginRight: theme.spacing(2),
    [theme.breakpoints.up(600 + theme.spacing(2) * 2)]: {
      width: '65vw',
      marginLeft: 'auto',
      marginRight: 'auto'
    }
  },
  layoutEmbedded: {
    width: '100%',
    maxWidth: 1140,
    marginLeft: 'auto',
    marginRight: 'auto'
  },
  paper: {
    marginTop: theme.spacing(3),
    marginBottom: theme.spacing(3),
    padding: theme.spacing(2),
    [theme.breakpoints.up(600 + theme.spacing(3) * 2)]: {
      marginTop: theme.spacing(6),
      marginBottom: theme.spacing(6),
      padding: theme.spacing(3)
    }
  },
  section: {
    marginTop: theme.spacing(2),
    marginBottom: theme.spacing(2),
    padding: theme.spacing(2)
  },
  subsection: {
    marginTop: theme.spacing(2),
    marginLeft: theme.spacing(2),
    marginBottom: theme.spacing(2),
    padding: theme.spacing(2)
  },
  stepper: {
    padding: theme.spacing(3, 0, 5)
  },
  buttons: {
    display: 'flex',
    justifyContent: 'flex-end'
  },
  button: {
    marginTop: theme.spacing(3),
    marginLeft: theme.spacing(1)
  }
}))

const datasetSteps = [
  'General Info',
  'Distribution',
  'Extra Properties',
  'Review & Download', 
  'Readme Editor'
]

const experimentSteps = [
  ...datasetSteps.slice(0, 3),
  'Experiment Properties',
  datasetSteps[3],
  'Readme Editor'
]

function cloneValues(value) {
  if (value instanceof Date) {
    return new Date(value.getTime())
  }
  if (Array.isArray(value)) {
    return value.map(cloneValues)
  }
  if (value && typeof value === 'object') {
    const copy = {}
    Object.keys(value).forEach((key) => {
      copy[key] = cloneValues(value[key])
    })
    return copy
  }
  return value
}

function toDatsJson(values) {
  return new FormToDats(cloneValues(values)).getJson()
}

function FormStatusObserver({
  activeStep,
  totalSteps,
  isConfirmed,
  hasReachedFinalStep,
  onFormStatusChange,
  onValuesEditedAfterConfirm
}) {
  const { errors, values } = useFormikContext()
  const onFormStatusChangeRef = React.useRef(onFormStatusChange)
  const confirmedValuesRef = React.useRef(null)
  const isValid = Object.keys(errors).length === 0
  const isReadyToPublish = isConfirmed && hasReachedFinalStep && isValid

  React.useEffect(() => {
    onFormStatusChangeRef.current = onFormStatusChange
  }, [onFormStatusChange])

  React.useEffect(() => {
    if (isConfirmed) {
      if (confirmedValuesRef.current === null) {
        confirmedValuesRef.current = values
      } else if (confirmedValuesRef.current !== values) {
        confirmedValuesRef.current = null
        if (onValuesEditedAfterConfirm) {
          onValuesEditedAfterConfirm()
        }
      }
    } else {
      confirmedValuesRef.current = null
    }
  }, [isConfirmed, values, onValuesEditedAfterConfirm])

  React.useEffect(() => {
    if (!onFormStatusChangeRef.current) {
      return
    }
    onFormStatusChangeRef.current({
      activeStep,
      totalSteps,
      isConfirmed,
      isValid,
      hasReachedFinalStep,
      isReadyToPublish
    })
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

function renderStep(
  step,
  classes,
  values,
  dats,
  isExperiment,
  nextClicked,
  { initialReadme, onReadmeChange, onPublish } = {}
) {
  switch (step) {
    case experimentSteps[0]:
      return (
        <GeneralForm
          classes={classes}
          isExperiment={isExperiment}
          values={values}
          nextClicked = {nextClicked}
        />
      )
    case experimentSteps[1]:
      return (
        <DistributionForm
          classes={classes}
          isExperiment={isExperiment}
          values={values}
        />
      )
    case experimentSteps[2]:
      return (
        <ExtraPropertiesForm
          classes={classes}
          isExperiment={isExperiment}
          values={values}
        />
      )
    case experimentSteps[3]:
      return (
        <ExperimentsForm
          classes={classes}
          isExperiment={isExperiment}
          values={values}
        />
      )
    case experimentSteps[4]:
      return (
        <CreateDatsSuccess
          classes={classes}
          dats={dats}
          isExperiment={isExperiment}
          onPublish={onPublish}
          values={values}
        />
      )
    case experimentSteps[5]:
      return (
        <ReadmeEditor
          buttonClass={classes.button}
          initialReadme={initialReadme}
          onReadmeChange={onReadmeChange}
          readmeStart={genDefaultReadme(values)}
          wrapperClass={classes.wrapper}
        />
      )
    default:
      throw new Error('Unknown step')
  }
}

/* eslint max-statements: "off" */
export function DatsEditorForm(props) {
  const {
    validationSchema,
    initialActiveStep,
    initialDats,
    initialReadme,
    onBlur,
    onSaveDraft,
    onPublish,
    onReadmeChange,
    onFormStatusChange,
    disableCssBaseline = false,
    hideSaveDraftButton = false,
    hideUploader = false,
    datsGetterRef
  } = props
  const classes = useStyles()
  const [activeStep, setActiveStep] = React.useState(initialActiveStep || 0)
  const [dats, setDats] = React.useState()
  const [valuesState, setValuesState] = React.useState(defaultDatsValues)
  const [isExperiment, setIsExperiment] = React.useState(false)
  const [isConfirmed, setIsConfirmed] = React.useState(false)
  const latestValuesRef = React.useRef(valuesState)
  const onBlurRef = React.useRef(onBlur)
  const blurTimerRef = React.useRef(null)
  const initialValues = React.useMemo(
    () => ({ ...valuesState, isExperiment }),
    [valuesState, isExperiment]
  )
  const handleValuesEditedAfterConfirm = React.useCallback(() => {
    setIsConfirmed(false)
  }, [])

  React.useEffect(() => {
    onBlurRef.current = onBlur
  }, [onBlur])

  React.useEffect(() => {
    if (!datsGetterRef) {
      return undefined
    }
    datsGetterRef.current = () => toDatsJson(latestValuesRef.current)
    return () => {
      datsGetterRef.current = null
    }
  }, [datsGetterRef])

  React.useEffect(() => {
    return () => {
      if (blurTimerRef.current) {
        clearTimeout(blurTimerRef.current)
      }
    }
  }, [])

  const handleFormBlur = () => {
    if (!onBlurRef.current) {
      return
    }
    if (blurTimerRef.current) {
      clearTimeout(blurTimerRef.current)
    }
    blurTimerRef.current = setTimeout(() => {
      blurTimerRef.current = null
      if (!onBlurRef.current) {
        return
      }
      try {
        onBlurRef.current(toDatsJson(latestValuesRef.current))
      } catch (err) {
        console.error('Failed to serialize DATS on blur:', err)
      }
    }, 0)
  }
  const steps = isExperiment ? experimentSteps : datasetSteps
  const postDatsSteps = isExperiment ? 2 : 2
  const hasReachedFinalStep = activeStep === steps.length - 1
  const [nextClicked, setNextClicked] = React.useState(false);
  const [validateOnChange, setValidateOnChange] = React.useState(false);
  const [formEmpty, setFormEmpty] = React.useState(false);

  React.useEffect(() => {
    if (activeStep < steps.length - postDatsSteps) {
      setIsConfirmed(false)
    }
  }, [activeStep, steps.length, postDatsSteps])

  const isLastStep = (activeStep) =>
    activeStep === steps.length - (postDatsSteps + 1)
  const shouldShowClearButton = (activeStep) =>
    activeStep <= steps.length - (postDatsSteps + 1)
  const shouldShowNextButton = (activeStep) =>
    activeStep <= steps.length - postDatsSteps
  const shouldShowUploader = (activeStep) =>
    activeStep <= steps.length - (postDatsSteps + 1)

  const onDatsReceived = (json) => {
    const formData = new DatsToForm(cloneValues(json)).getJson()
    //console.log('formData', formData)
    setValuesState(formData)
    setIsConfirmed(false)
    if(formData.experimentsLanguages.length > 0){
      setIsExperiment(true)
    }
    else{
      setIsExperiment(false)
    }
  }

  React.useEffect(() => {
    if (initialDats && Object.keys(initialDats).length > 0) {
      onDatsReceived(initialDats)
    }
  }, [initialDats])

  const handleRadioChange = (event) => {
    setIsExperiment(event.target.value === 'experiment')
    setActiveStep(0)
    setIsConfirmed(false)
  }

  const toggleIsExperiment = () => {
    setIsExperiment(!isExperiment)
    setActiveStep(0)
    setIsConfirmed(false)
  }

  function cleanModifiedErrors(modifiedErrors) {
    if(!isExperiment){
      const fieldsToRemove = {
        1: ['size', 'access', 'files', 'conpStatus'],
        2: ['reb_info', 'contact', 'primaryPublications', 'subjects']
      };
      
      Object.entries(fieldsToRemove).forEach(([step, fields]) => {
        if (activeStep !== parseInt(step)) {
          fields.forEach(field => {
            if (modifiedErrors[field]) {
              delete modifiedErrors[field];
            }
          });
        }
      });
    } else if (isExperiment) {
      const fieldsToRemove = {
        1: ['size', 'access', 'files', 'conpStatus'],
        2: ['contact', 'registrationPageURL', 'reb_info', 'primaryPublications', 'subjects'],
        3: ['types', 'experimentsRequiredSoftware', 'experimentsFunctionAssessed', 'experimentsLanguages', 'experimentsModalities']
      };
      
      Object.entries(fieldsToRemove).forEach(([step, fields]) => {
        if (activeStep !== parseInt(step)) {
          fields.forEach(field => {
            if (modifiedErrors[field]) {
              delete modifiedErrors[field];
            }
          });
        }
      });
    }

    return modifiedErrors;
  }

  const handleNext = (errors, values, setFieldTouched) => {
    let modifiedErrors = { ...errors };
    //console.log('value top', values)
    setNextClicked(true)
    modifiedErrors = cleanModifiedErrors(modifiedErrors)

    if (Object.keys(modifiedErrors).length === 0) {
      setTimeout(() => {
        setActiveStep(activeStep + 1)
        window.scrollTo(0, 0)
      }, 200)
    }
    else {
      // Scroll to the first field with an error
      var firstErrorKey = Object.keys(modifiedErrors)[0];
      var errorFieldSelector = `[name="${firstErrorKey}"]`;
      var errorFieldElement = document.querySelector(errorFieldSelector);
      if (firstErrorKey === 'access') {
        firstErrorKey = firstErrorKey + '.landingPage';
      } else if (firstErrorKey === 'creators') {
        firstErrorKey = firstErrorKey + '.0.name';
      } else if (firstErrorKey === 'size') {
        firstErrorKey = firstErrorKey + '.value';
      } else if (firstErrorKey === 'contact') {
        firstErrorKey = firstErrorKey + '.name';
      }
      else if (firstErrorKey === 'primaryPublications') {
        for (let i = 0; i < 20; i++) {
          if (errors.primaryPublications[i] && errors.primaryPublications[i].title) {
            firstErrorKey = `primaryPublications.${i}.title`;
            break;
          } else if (errors.primaryPublications[i] && errors.primaryPublications[i].authors) {
            firstErrorKey = `primaryPublications.${i}.authors.0.fullName`;
            break;
          } else if (errors.primaryPublications?.[i]?.dates?.[0]?.date) {
            firstErrorKey = `primaryPublications.${i}.dates.0.date`;
            break;
          } else if (errors.primaryPublications?.[i]?.identifier?.identifier) {
            firstErrorKey = `primaryPublications.${i}.identifier.identifier`;
            break;
          } else if (errors.primaryPublications?.[i]?.identifier?.identifierSource) {
            firstErrorKey = `primaryPublications.${i}.identifier.identifierSource`;
            break;
          }
        }
      }
      if(firstErrorKey === 'primaryPublications.0.dates.0.date'){
        errorFieldSelector = `[id='mui-component-select-${firstErrorKey}']`;
      }
      else{
        errorFieldSelector = `[data-testid="${firstErrorKey}"]`;
      }
      errorFieldElement = document.querySelector(errorFieldSelector);

      if (errorFieldElement === null) {
        if(firstErrorKey == 'creators.0.name'){
          firstErrorKey = 'creators.0.fullName'
          errorFieldSelector = `[data-testid="${firstErrorKey}"]`;
          errorFieldElement = document.querySelector(errorFieldSelector);
        }
        else{
          firstErrorKey += '.0';
          errorFieldSelector = `[data-testid="${firstErrorKey}"]`;
          errorFieldElement = document.querySelector(errorFieldSelector);
        }
      }
      if (firstErrorKey === 'conpStatus' && errorFieldElement) {
        let parentDivElement = errorFieldElement.parentNode;
        let childDivElement = parentDivElement.querySelector('div');
    
        childDivElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (childDivElement.focus) {
          childDivElement.focus();
          childDivElement.blur();
          childDivElement.focus();
        }
      } else if (firstErrorKey === 'privacy' && errorFieldElement) {
          let parentDivElement = errorFieldElement.parentNode;
          let childDivElement = parentDivElement.querySelector('div');
   
          childDivElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (childDivElement.focus) {
            childDivElement.focus();
            childDivElement.blur();
            childDivElement.focus();
          }
      } else if (firstErrorKey === 'licenses.0' && errorFieldElement) {
        setFieldTouched('licenses', true, false);
        let childDivElement = errorFieldElement.querySelector('div');
        if (childDivElement) {
          childDivElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (childDivElement.focus) {
            childDivElement.focus();
            childDivElement.blur();
            childDivElement.focus();
          }
        }
      } else if (firstErrorKey === 'reb_info'){
        let childDivElement = document.querySelector('#mui-component-select-reb_info');
        if (childDivElement) {
          childDivElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (childDivElement.focus) {
            childDivElement.focus();
            childDivElement.blur();
            childDivElement.focus();
          }
        }

      } else if (errorFieldElement) {
        errorFieldElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (errorFieldElement.focus) {
          errorFieldElement.focus();
          errorFieldElement.blur();
          errorFieldElement.focus();
        }
      } 
    }
  }

  const handleConfirm = (errors, values) => {
    //console.log('valuesConfirm', values)
    setNextClicked(true); // Set when 'Confirm' is clicked
    setValidateOnChange(true);

    if (Object.keys(errors).length === 0) {
      //console.log('no error')
    }
    else {
      var firstErrorKey = Object.keys(errors)[0];
      var errorFieldSelector = `[name="${firstErrorKey}"]`;
      var errorFieldElement = document.querySelector(errorFieldSelector);
      if (firstErrorKey === 'experimentsRequiredSoftware') {
        firstErrorKey = firstErrorKey + '.0.software';
      } else if (firstErrorKey === 'creators') {
        firstErrorKey = firstErrorKey + '.0.name';
      } else if (firstErrorKey === 'size') {
        firstErrorKey = firstErrorKey + '.value';
      } else if (firstErrorKey === 'primaryPublications') {
        for (let i = 0; i < 20; i++) {
          if (errors.primaryPublications[i] && errors.primaryPublications[i].title) {
            firstErrorKey = `primaryPublications.${i}.title`;
            break;
          } else if (errors.primaryPublications[i] && errors.primaryPublications[i].authors) {
            firstErrorKey = `primaryPublications.${i}.authors.0.fullName`;
            break;
          } else if (errors.primaryPublications?.[i]?.dates?.[0]?.date) {
            firstErrorKey = `primaryPublications.${i}.dates.0.date`;
            break;
          } else if (errors.primaryPublications?.[i]?.identifier?.identifier) {
            firstErrorKey = `primaryPublications.${i}.identifier.identifier`;
            break;
          } else if (errors.primaryPublications?.[i]?.identifier?.identifierSource) {
            firstErrorKey = `primaryPublications.${i}.identifier.identifierSource`;
            break;
          }
        }
      }
      if(firstErrorKey === 'primaryPublications.0.dates.0.date'){
        errorFieldSelector = `[id='mui-component-select-${firstErrorKey}']`;
      }
      else{
        errorFieldSelector = `[data-testid="${firstErrorKey}"]`;
      }
      errorFieldElement = document.querySelector(errorFieldSelector);
      if (errorFieldElement === null) {
        firstErrorKey += '.0';
        errorFieldSelector = `[data-testid="${firstErrorKey}"]`;
        errorFieldElement = document.querySelector(errorFieldSelector);
      }
      if ((firstErrorKey === 'experimentsRequiredSoftware.0.software' || firstErrorKey === 'experimentsFunctionAssessed.0' || firstErrorKey === 'experimentsModalities.0') && errorFieldElement) {
          let childDivElement = errorFieldElement.querySelector('div');
          childDivElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (childDivElement.focus) {
            childDivElement.focus();
            childDivElement.blur();
            childDivElement.focus();
          }
      } else if (errorFieldElement) {
        errorFieldElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (errorFieldElement.focus) {
          errorFieldElement.focus();
          errorFieldElement.blur();
          errorFieldElement.focus();
        }
      }
    }
  };

  const handleBack = () => {
    setActiveStep(activeStep - 1)
  }

  const handleClear = () => {
    setValuesState(defaultDatsValues)
    setActiveStep(0)
    setIsConfirmed(false)
    window.scrollTo(0, 0)
  }

  const downloadDats = (formData) => {
    if (!formData || Object.keys(formData).length === 0) {
      alert('No data available to download.')
      return
    }
    //console.log(formData)
    const datsJson = toDatsJson(formData)
    const element = document.createElement('a')
    const file = new Blob([JSON.stringify(datsJson, null, 2)], {
      type: 'text/plain'
    })
    element.href = URL.createObjectURL(file)
    element.download = 'DATS.json'
    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
  }

  const handleSaveDraft = (values) => {
    if (onSaveDraft) {
      const datsJson = toDatsJson(values)
      onSaveDraft(datsJson)
    } else {
      downloadDats(values)
    }
  }

  /* eslint react/jsx-newline: "off" */
  /* eslint react/jsx-max-depth: "off" */
  /* eslint react/forbid-component-props: "off" */
  /* eslint no-ternary: "off" */
  /* eslint no-nested-ternary: "off" */
  return (
    <React.Fragment>
      {!disableCssBaseline && <CssBaseline />}

      <div
        className={disableCssBaseline ? classes.layoutEmbedded : classes.layout}
      >
        <Paper className={classes.paper}>
          <Typography align='center' component='h1' variant='h4'>
            Metadata Editor
          </Typography>

          <Stepper activeStep={activeStep} className={classes.stepper}>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>
          <Formik
            enableReinitialize
            initialValues={initialValues}
            onSubmit={(data, { setSubmitting }) => {
              setSubmitting(true)
              const datsJson = toDatsJson(data)
              // console.log('datsJson', datsJson)
              setDats(datsJson)
              if (onSaveDraft) {
                onSaveDraft(datsJson)
              }
              setIsConfirmed(true)
              setActiveStep(activeStep + 1)
              setSubmitting(false)
            }}
            // validateOnChange={validateOnChange}
            validateOnChange={true}
            validationSchema={validationSchema || defaultDatsValidationSchema}
            context={{ isExperiment: isExperiment }} 
          >
            {({ values, errors, touched, isSubmitting, handleReset, setFieldTouched }) => {
              latestValuesRef.current = values
              return (
              <Form onBlur={onBlur ? handleFormBlur : undefined}>
                <FormStatusObserver
                  activeStep={activeStep}
                  hasReachedFinalStep={hasReachedFinalStep}
                  isConfirmed={isConfirmed}
                  onFormStatusChange={onFormStatusChange}
                  onValuesEditedAfterConfirm={handleValuesEditedAfterConfirm}
                  totalSteps={steps.length}
                />
                {shouldShowUploader(activeStep) ? (
                  <React.Fragment>
                    {!hideUploader && (
                      <div className={classes.section}>
                        <DatsUploader onDatsReceived={onDatsReceived} />
                      </div>
                    )}

                    {/* <Grid
                      alignItems='center'
                      component='label'
                      container
                      justifyContent='center'
                      spacing={1}
                    >
                      <Grid item>Dataset</Grid>
                      <Grid item>
                        <Switch
                          checked={isExperiment}
                          name='isExperimentSwitch'
                          onChange={toggleIsExperiment}
                        />
                      </Grid>
                      <Grid item>Experiment</Grid>
                    </Grid> */}
                    <Grid container direction="column" alignItems="center" justifyContent="center">
                    <FormControl component="fieldset" className={classes.formControl}>
                      <RadioGroup
                        
                        aria-label="isExperiment"
                        name="isExperiment"
                        value={isExperiment ? 'experiment' : 'dataset'}
                        onChange={handleRadioChange}
                      >
                        <FormControlLabel value="dataset" control={<Radio />} label="Dataset" style={{ fontSize: '1rem' }}/>
                        <FormControlLabel value="experiment" control={<Radio />} label="Experiment" style={{ fontSize: '1rem' }}/>
                      </RadioGroup>
                    </FormControl>
                    </Grid>


                  </React.Fragment>
                ) : null}

                {renderStep(
                  steps[activeStep],
                  classes,
                  values,
                  dats,
                  isExperiment,
                  nextClicked,
                  {
                    initialReadme,
                    onReadmeChange,
                    onPublish: onPublish
                      ? (resolvedDats) =>
                          onPublish(resolvedDats || toDatsJson(values))
                      : undefined
                  }
                )}

                <div className={classes.buttons}>
                {!hideSaveDraftButton &&
                  (activeStep < 3 || (isExperiment && activeStep < 4)) && (
                  <Button
                    className={classes.button}
                    style={{ marginRight: 'auto' }}
                    onClick={() => handleSaveDraft(values)}
                    variant="outlined"
                  >
                    Save a draft
                  </Button>
                )}

                  {shouldShowClearButton(activeStep) ? (
                    <Button
                      className={classes.button}
                      onClick={() => {
                        handleClear()
                        handleReset()
                      }}
                      variant='contained'
                    >
                      Clear
                    </Button>
                  ) : null}

                  {activeStep !== 0 && (
                    <Button
                      className={classes.button}
                      onClick={handleBack}
                      variant='contained'
                    >
                      {shouldShowNextButton(activeStep) ? 'Back' : 'Edit'}
                    </Button>
                  )}

                  {!shouldShowNextButton(activeStep) && onPublish ? (
                    <Button
                      className={classes.button}
                      color='primary'
                      onClick={() => onPublish(dats || toDatsJson(values))}
                      variant='contained'
                    >
                      Publish
                    </Button>
                  ) : null}

                  <div className={classes.wrapper}>
                    {isLastStep(activeStep) ? (
                      <Button
                        className={classes.button}
                        color='primary'
                        disabled={isSubmitting}
                        type='submit'
                        variant='contained'
                        //onClick={handleConfirm}
                        onClick={() => handleConfirm(errors ,values)} 
                      >
                        Confirm
                      </Button>
                    ) : shouldShowNextButton(activeStep) ? (
                      <Button
                        className={classes.button}
                        color='primary'
                        onClick={() => handleNext(errors, values, setFieldTouched)}  
                        variant='contained'
                      >
                        Next
                      </Button>
                    ) : (
                      <Button
                        className={classes.button}
                        color='primary'
                        onClick={() => {
                          handleClear()
                          handleReset()
                        }}
                        variant='contained'
                      >
                        Start a new record
                      </Button>
                    )}

                    {isSubmitting ? (
                      <CircularProgress
                        className={classes.buttonProgress}
                        size={24}
                      />
                    ) : null}
                  </div>
                </div>

                <DatsErrors
                  className={classes.section}
                  isExperiment={isExperiment}
                  errors={errors}
                  touched={touched}
                  formEmpty={formEmpty}
                />
              </Form>
              )
            }}
          </Formik>
        </Paper>
      </div>
    </React.Fragment>
  )
}
