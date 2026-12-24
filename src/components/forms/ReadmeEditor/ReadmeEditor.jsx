import {Button, Box, Typography} from '@material-ui/core'
import React, { useEffect } from 'react'
import MDEditor from '@uiw/react-md-editor'
import rehypeSanitize from 'rehype-sanitize'

// A dataset's README: what someone needs before downloading it. (Experiments
// keep their own template, genExperimentReadme.)
export function genDatasetReadme(values) {
  const list = (a) => (a || []).filter(Boolean)
  const publications = list(values.primaryPublications)
    .filter((p) => p.title)
    .map((p) => `* ${p.title}${p.identifier && p.identifier.identifier ? ` (${p.identifier.identifier})` : ''}`)
    .join('\n')
  const species = list(values.isAbout).map((i) => i.name || i).filter(Boolean).join(', ')
  const formats = list(values.formats).join(', ')
  const size = values.size && values.size.value ? `${values.size.value} ${values.size.units || ''}`.trim() : ''
  const licenses = list(values.licenses).map((l) => l.value || l).join(', ')
  const contact = values.contact && (values.contact.name || values.contact.email)
    ? `${values.contact.name || ''}${values.contact.email ? ` (${values.contact.email})` : ''}`
    : ''
  return `# ${values.title}

${values.description}

## How the data were collected

<!-- Study design, participants or samples, equipment, acquisition protocol. -->

## What the dataset contains

${[
    values.subjects && values.subjects.value ? `* Subjects: ${values.subjects.value}` : '',
    species ? `* Species: ${species}` : '',
    values.files ? `* Files: ${values.files}` : '',
    size ? `* Size: ${size}` : '',
    formats ? `* Formats: ${formats}` : ''
  ].filter(Boolean).join('\n')}

<!-- How the files are organized (e.g. BIDS), and what each folder holds. -->

## Getting access

${values.privacy && values.privacy !== 'open'
    ? `Access is ${values.privacy}${values.registrationPageURL ? `: ${values.registrationPageURL}` : '.'}`
    : 'The data are open.'}

## How to cite

${publications || '<!-- The publication that describes these data, if any. -->'}

## License

${licenses}

## Contact

${contact}
`
}

export function genDefaultReadme(values) {
  return values.isExperiment ? genExperimentReadme(values) : genDatasetReadme(values)
}

export function genExperimentReadme(values) {
  const publications = values.primaryPublications
    .map((publication) => publication.title)
    .join(', ')
  const identifier = values.identifier.identifier || ''
  const functionsAssessed = values.experimentsFunctionAssessed.join(', ')
  const languages = values.experimentsLanguages.join(', ')
  const validationMeasures = values.experimentsValidationMeasures.join(', ')
  const validationPopulations =
    values.experimentsValidationPopulations.join(', ')
  const licenses = values.licenses.join(', ')
  const accessibility = values.experimentsAccessibility.join(', ')
  const modalities = values.experimentsModalities.join(', ')
  const devices = values.experimentsRequiredDevices.join(', ')
  const software = values.experimentsRequiredSoftware
    .map((value) => `${value.software} version ${value.version}`)
    .join(', ')
  return `# ${values.title}

${values.description}

**Publication:** ${publications}

**Experiment DOI:** ${identifier}

**Functions assessed:** ${functionsAssessed}

## Features

**Languages:** ${languages}

**Validation:**
  * Measures: ${validationMeasures}
  * Populations: ${validationPopulations}

**Accessibility:** ${accessibility}

**Modalities:** ${modalities}

**Devices:** ${devices}

**Species:** ${values.isAbout.map((isAbout) => isAbout.name).join(', ')}

## Development

**Software:** ${software}

**Requirements:** ${values.experimentsAdditionalRequirements}

## Administration

## Procedure and Conditions

## Output Files

## Scoring

## Additional Features

## Planned Features

## How to Contribute

## Contributors

## License and Attribution

**License:** ${licenses}

## Additional Reading
`
}

/* eslint react/forbid-component-props: "off" */

export function ReadmeEditor(props) {
  const {
    readmeStart,
    // --- LORIS MODS ---
    initialReadme,
    onReadmeChange,
    // --- END LORIS MODS ---
    wrapperClass,
    buttonClass
  } = props
  const hasInitialReadme = initialReadme !== undefined && initialReadme !== null
  const [readme, setReadme] = React.useState(
    hasInitialReadme ? initialReadme : readmeStart
  )

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // --- LORIS MODS ---
  useEffect(() => {
    if (hasInitialReadme) {
      setReadme(initialReadme)
    }
  }, [hasInitialReadme, initialReadme])

  const handleReadmeChange = (value) => {
    const nextValue = value != null ? value : ''
    setReadme(nextValue)
    if (onReadmeChange) {
      onReadmeChange(nextValue)
    }
  }
  // --- END LORIS MODS ---

  function downloadReadme() {
    const element = document.createElement('a')
    const file = new Blob([readme], { type: 'text/plain' })
    element.href = URL.createObjectURL(file)
    element.download = 'README.md'

    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
  }

  const onClick = React.useCallback(downloadReadme, [readme])

  // Style spécifique pour la prévisualisation Markdown
  const markdownPreviewStyle = {
    backgroundColor: 'white', // Fond blanc
    color: 'black'            // Texte noir
  };

  const editorStyle = {
    background: 'white', // Fond blanc pour l'éditeur
    color: 'black',      // Texte noir pour l'éditeur
  };

  return (
    <React.Fragment>
      <div style={{ height: '400px' }}>
        <MDEditor
          height="400px"
          onChange={handleReadmeChange}
          style={editorStyle} 
          previewOptions={{ rehypePlugins: [[rehypeSanitize]], style: markdownPreviewStyle, }}
          value={readme}
        />
        <style>
          {`
            .w-md-editor-toolbar { background-color: white !important; color: black !important; }
            .w-md-editor-toolbar li > button { color: black !important; }
            .w-md-editor-text-input { color: black !important; -webkit-text-fill-color: black !important;}
            .w-md-editor-input { scrollbar-color: #888 #f0f0f0; }
            .w-md-editor-preview { scrollbar-color: #888 #f0f0f0; }
          `}
        </style>
      </div>

      <Box paddingTop={3}>
        <Typography gutterBottom variant='body1'>
          Click the "Download" button below to download your "README" file. This is 
          the second of the two files you will need to provide for the creation of your 
          dataset page in the CONP Portal.
        </Typography>
      </Box>

      <Box> 
        <Typography gutterBottom variant='body1'>
          To edit the current DATS file, click on the 'EDIT' button.
        </Typography>
      </Box>

      <Box paddingBottom={1}> 
        <Typography gutterBottom variant='body1'>
          To start a new record, click on 'START A NEW RECORD'.
        </Typography>
      </Box>

      <div className={wrapperClass}>
        {/* <Box paddingBottom={10}> */}
          <Button
            className={buttonClass}
            color='primary'
            onClick={onClick}
            variant='contained'
          >
            Download
          </Button>
        {/* </Box> */}
      </div>
    </React.Fragment>
  )
}
