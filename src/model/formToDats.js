import { format, parseISO, isValid } from 'date-fns'
import { doiRegex } from './datsSpec'

// "10.x/y", "doi:10.x/y" and "http://dx.doi.org/10.x/y" are all written https://doi.org/10.x/y
export function normalizeIdentifier(value) {
  const v = String(value || '').trim()
  const m = v.match(doiRegex)
  return m ? `https://doi.org/${m[1]}` : v
}

// An author given only as first and last names gets a full name too
// ("First M Last"): the Portal and citations read fullName first.
export function completeAuthorName(author) {
  const has = (x) => typeof x === 'string' && x.trim() !== ''
  if (author && !has(author.fullName) && has(author.firstName) && has(author.lastName)) {
    author.fullName = [author.firstName, author.middleInitial, author.lastName]
      .filter(has).map((x) => x.trim()).join(' ')
  }
  return author
}

class FormToDats {
  constructor(data) {
    this.data = data
  }

  getJson() {
    const json = {
      title: this.data.title,
      description: this.data.description,
      identifier: this.data.identifier,
      dates: (this.data.dates || []).reduce((acc, date) => {
        if (!date || !date.date) {
          return acc
        }
        let parsedDate = null
        if (date.date instanceof Date) {
          parsedDate = date.date
        } else if (typeof date.date === 'string') {
          const trimmed = date.date.trim()
          if (trimmed) {
            parsedDate = /^\d{4}-\d{2}-\d{2}/.test(trimmed)
              ? parseISO(trimmed.slice(0, 10))
              : new Date(trimmed)
          }
        }
        if (parsedDate && isValid(parsedDate)) {
          acc.push({
            date: `${format(parsedDate, 'yyyy-MM-dd')} 00:00:00`,
            type: {
              value: (date.description || '').toLowerCase()
            }
          })
        }
        return acc
      }, []),
      creators: this.data.creators.map((creator) => {
        const c = creator
        if (c.type === 'Person' && Object.keys(c).includes('name')) {
          c.fullName = c.name
          delete c.name
        } else if (
          c.type === 'Organization' &&
          Object.keys(c).includes('fullName')
        ) {
          c.name = c.fullName
          delete c.fullName
        }
        if (creator.role)
          c.roles = [
            {
              value: creator.role
            }
          ]
        if (c.type === 'Person' && creator.orcid) {
          c.extraProperties = [
            {
              category: 'ORCID',
              values: [
                {
                  value: creator.orcid
                }
              ]
            }
          ]
        }
        delete c.type
        delete c.role
        delete c.orcid
        return c
      }),
      types: this.data.types.map((type) => {
        return {
          information: {
            value: type
          }
        }
      }),
      version: this.data.version,
      privacy: this.data.privacy,
      licenses: this.data.licenses.map((license) => {
        return {
          name: license
        }
      }),
      distributions: [
        {
          formats: this.data.formats.map((format) => {
            const nifti = ['NIFTI', 'NII', 'NIIGZ']
            const gifti = ['GIFTI', 'GII']
            const f = format.toUpperCase().replace(/\./g, '')
            if (nifti.includes(f)) {
              return 'NIfTI'
            } else if (gifti.includes(f)) {
              return 'GIfTI'
            } else if (f === 'BIGWIG') {
              return 'bigWig'
            } else if (f === 'RNA-SEQ') {
              return 'RNA-Seq'
            }
            return f
          }),
          size: parseFloat(this.data.size.value),
          unit: {
            value: this.data.size.units
          },
          access: {
            landingPage: this.data.access.landingPage,
            authorizations: [
              {
                value: this.data.access.authorization
              }
            ]
          }
        }
      ],
      primaryPublications: this.data.primaryPublications.map((pp) => {
        if (pp.identifier && pp.identifier.identifier) {
          pp.identifier.identifier = normalizeIdentifier(pp.identifier.identifier)
        }
        pp.authors = (pp.authors || []).map(completeAuthorName)
        return Object.assign(pp, {
          // DATS dates are {date, type}: empty rows (the form starts with one)
          // are dropped, and the form's own "description" key is not written,
          // or the record fails conp-dataset's validator.
          dates: (pp.dates || []).filter((date) => date && date.date).map((date) => {
            delete date.description
            // let parsedDate;
            // if (Date.parse(date.date)) { // Vérifier si date.date est déjà une date valide
            //   parsedDate = new Date(date.date);
            // } else {
            //   parsedDate = parseISO(date.date); // Essayer de parser comme ISO si ce n'est pas une date valide
            // }
  
            return Object.assign(date, {
              // date: isValid(parsedDate) ? `${format(parsedDate, 'yyyy-MM-dd')} 00:00:00` : "Date invalide",
              date: `${date.date}`,
              type: {
                // value: date.type.value.toLowerCase()
                value: date.type && date.type.value ? date.type.value.toLowerCase() : " "
              }
            })
          })
        })
      }),
      isAbout: this.data.isAbout.map((item) => {
        const i = item
        const species = {
          'Homo sapiens': '9606',
          'Mus musculus': '10090',
          'Callithrix jacchus': '9483',
          'Ondatra zibethicus': '10060',
          'Macaca mulatta': '9544'
        }
        if (i.type === 'Species' && Object.keys(species).includes(i.name)) {
          i.identifier = {
            identifier: `https://www.ncbi.nlm.nih.gov/taxonomy/${
              species[i.name]
            }`,
            identifierSource: 'NCBI Taxonomy Database'
          }
        }
        delete i.type
        return i
      }),
      spatialCoverage: this.data.spatialCoverage,
      aggregation: this.data.aggregation,
      dimensions: this.data.dimensions.map((item) => {
        return {
          name: {
            value: item.name
          },
          description: item.description
        }
      }),
      acknowledges: [
        {
          name: 'Grants',
          funders: this.data.acknowledges
        }
      ],

      keywords: this.data.keywords.map((keyword) => {
        return {
          value: keyword
        }
      }),

      extraProperties: []
    }

    const contactName = (this.data.contact && this.data.contact.name) || ''
    const contactEmail = (this.data.contact && this.data.contact.email) || ''
    const contactValue =
      contactName || contactEmail
        ? [contactName, contactEmail].filter(Boolean).join(', ')
        : ''

    const extraProperties = [
      {
        category: 'subjects',
        values: [
          {
            // value: this.data.subjects.applicable ? this.data.subjects.value : 'N/A'
            value: this.data.subjects.applicable && this.data.subjects.value != null ? this.data.subjects.value : 'N/A'
          }
        ]
      },
      {
        category: 'files',
        values: [
          {
            value: this.data.files
          }
        ]
      },
      {
        category: 'CONP_status',
        values: [
          {
            value: this.data.conpStatus
          }
        ]
      },
      {
        category: 'origin_city',
        values: [
          {
            value: this.data.origin.city
          }
        ]
      },
      {
        category: 'origin_province',
        values: [
          {
            value: this.data.origin.province
          }
        ]
      },
      {
        category: 'origin_country',
        values: [
          {
            value: this.data.origin.country
          }
        ]
      },
      {
        category: 'logo',
        values: [
          {
            value:
              this.data.logo.type === 'url'
                ? this.data.logo.url
                : this.data.logo.fileName
          }
        ]
      },
      {
        category: 'registrationPage',
        values: [
          {
            value: this.data.registrationPageURL
          }
        ]
      },
      {
        category: 'contact',
        values: [
          {
            value: contactValue
          }
        ]
      },
      {
        category: 'derivedFrom',
        values: [
          {
            value: this.data.derivedFrom
          }
        ]
      },
      {
        category: 'parent_dataset_id',
        values: [
          {
            value: this.data.parentDatasetId
          }
        ]
      },
      {
        category: 'experimentFunctionAssessed',
        values: this.data.experimentsFunctionAssessed.map((val) => {
          return { value: val }
        })
      },
      {
        category: 'experimentLanguages',
        values: this.data.experimentsLanguages.map((language) => {
          return {
            value: language
          }
        })
      },
      {
        category: 'experimentValidationMeasures',
        values: this.data.experimentsValidationMeasures.map((validation) => {
          return {
            value: validation
          }
        })
      },
      {
        category: 'experimentValidationPopulations',
        values: this.data.experimentsValidationPopulations.map((validation) => {
          return {
            value: validation
          }
        })
      },
      {
        category: 'experimentAccessibility',
        values: this.data.experimentsAccessibility.map((accessibility) => {
          return {
            value: accessibility
          }
        })
      },
      {
        category: 'experimentModalities',
        values: this.data.experimentsModalities.map((modality) => {
          return {
            value: modality
          }
        })
      },
      {
        category: 'experimentRequiredDevices',
        values: this.data.experimentsRequiredDevices.map((device) => {
          return {
            value: device
          }
        })
      },
      {
        category: 'experimentRequiredSoftware',
        values: this.data.experimentsRequiredSoftware.map((software) => {
          return {
            value: `${software.software} version ${software.version}`
          }
        })
      },
      {
        category: 'experimentStimuli',
        values: this.data.experimentsStimuli.map((stimulus) => {
          return {
            value: stimulus
          }
        })
      },
      {
        category: 'experimentAdditionalRequirements',
        values: [{ value: this.data.experimentsAdditionalRequirements }]
      }
    ]

    const rebNumber = {
      category: 'REB_number',
      values: [
        {
          value: this.data.reb_number
        }
      ]
    }

    const ethicsStatement =
      'In submitting this dataset for inclusion, I declare that '
    if (this.data.isExperiment) {
      // no ethics statement for an experiment (see datsSpec reb_info)
    } else if (this.data.reb_info === 'option_1') {
      extraProperties.push(
        {
          category: 'REB_statement',
          values: [
            {
              value:
                `${ethicsStatement}participants have provided a valid informed consent to` +
                ` the de-identification and deposit of their data` +
                ` in an open-access portal.`
            }
          ]
        },
        rebNumber
      )
    } else if (this.data.reb_info === 'option_2') {
      extraProperties.push(
        {
          category: 'REB_statement',
          values: [
            {
              value:
                `${ethicsStatement}a waiver or other authorization to deposit these` +
                ` de-identified data in an open-access portal was` +
                ` obtained from a research ethics body` +
                ` (REB, IRB, REC, etc.).`
            }
          ]
        },
        rebNumber
      )
    } else if (this.data.reb_info === 'option_3') {
      extraProperties.push(
        {
          category: 'REB_statement',
          values: [
            {
              value:
                `${ethicsStatement}local law or a relevant institutional authorization` +
                ` otherwise enables the deposit of these data in an` +
                ` open-access portal.`
            }
          ]
        },
        rebNumber
      )
    } else if (this.data.reb_info === 'option_4') {
      extraProperties.push(
        {
          category: 'REB_statement',
          values: [
            {
              value: `${ethicsStatement}these data are not derived from human participants.`
            }
          ]
        },
        rebNumber
      )
    }

    extraProperties.forEach((p) => {
      if (p.values.length > 0 && p.values[0].value) {
        json.extraProperties.push(p)
      }
    })

    if (this.data.origin.institution)
      json.extraProperties.splice(
        json.extraProperties.findIndex((e) => e.category === 'CONP_status') + 1,
        0,
        {
          category: 'origin_institution',
          values: [
            {
              value: this.data.origin.institution
            }
          ]
        }
      )
    if (this.data.origin.consortium)
      json.extraProperties.splice(
        json.extraProperties.findIndex((e) => e.category === 'CONP_status') + 1,
        0,
        {
          category: 'origin_consortium',
          values: [
            {
              value: this.data.origin.consortium
            }
          ]
        }
      )

    if (json.isAbout.length === 0) {
      delete json.isAbout
    }
    if (json.spatialCoverage.length === 0) {
      delete json.spatialCoverage
    }
    if (json.aggregation === '') {
      delete json.aggregation
    }
    if (json.dimensions.length === 0) {
      delete json.dimensions
    }
    if (json.acknowledges[0].funders.length === 0) {
      delete json.acknowledges
    }
    if (json.keywords.length === 0) {
      delete json.keywords
    }
    if (json.dates.length === 0) {
      delete json.dates
    }
    if (json.identifier.identifier === '') {
      delete json.identifier
    }
    if (json.primaryPublications.length === 0) {
      delete json.primaryPublications
    }

    // Put back what the form doesn't edit (see datsToForm HANDLED_FIELDS),
    // then drop extra properties left without a real value.
    const kept = this.data._preserved
    const detail = kept && kept.detail
    if (detail) {
      json.types = json.types.map((t) => detail.types[t.information.value] || t)
      json.licenses = json.licenses.map((l) => detail.licenses[l.name] || l)
      if (detail.distribution && json.distributions[0]) {
        const d = json.distributions[0]
        Object.keys(detail.distribution).forEach((key) => {
          if (!(key in d)) d[key] = detail.distribution[key]
        })
        const access = detail.distribution.access || {}
        Object.keys(access).forEach((key) => {
          if (!(key in d.access)) d.access[key] = access[key]
        })
      }
      if (detail.contact) {
        const was = String((detail.contact.values && detail.contact.values[0] && detail.contact.values[0].value) || '')
        const now = json.extraProperties.find((p) => p.category === 'contact')
        const name = this.data.contact && this.data.contact.name
        const email = this.data.contact && this.data.contact.email
        if (now && name && was.startsWith(name) && (!email || was.includes(email))) {
          now.values = detail.contact.values
        }
      }
      ;(json.primaryPublications || []).forEach((pub, i) => {
        const original = detail.publicationDates[i] || []
        pub.dates = (pub.dates || []).map((d, j) => {
          const o = original[j]
          return o && o.date && String(o.date).startsWith(String(d.date)) ? o : d
        })
      })
    }
    if (kept) {
      Object.keys(kept.fields || {}).forEach((key) => {
        if (!(key in json)) json[key] = kept.fields[key]
      })
      ;(kept.extraProperties || []).forEach((prop) => {
        if (!json.extraProperties.some((e) => e.category === prop.category)) json.extraProperties.push(prop)
      })
    }
    const isEmpty = (v) => v === '' || v === null || v === undefined || (Array.isArray(v) && v.length === 0)
    json.extraProperties = (json.extraProperties || []).filter(
      (p) => p && Array.isArray(p.values) && p.values.some((v) => v && !isEmpty(v.value))
    )
    delete json._preserved

    Object.keys(json).forEach((key) => json[key] == null && delete json[key])

    return json
  }
}

export default FormToDats
