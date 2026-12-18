export const manifest = {
  "schema": 1,
  "id": "mi-salud-mx",
  "name": "Mi Salud",
  "version": "0.1.0",
  "description": "Organiza la salud ficticia de Mariana y prepara su consulta con agentes.",
  "author": "Mi Salud",
  "icon": "mariana.svg",
  "color": "#32634f",
  "category": "productivity",
  "permissions": [
    "agent"
  ],
  "sdk": 8,
  "contributes": {
    "panel": {
      "entry": "index.html",
      "size": {
        "width": 430,
        "height": 730
      }
    }
  },
  "agent": {
    "summary": "Organiza datos ficticios de Mariana y guarda un resumen para consulta; incluye una revisión de medicamentos con referencias.",
    "actions": [
      {
        "name": "get_patient_summary",
        "description": "Reads a compact fictional Mariana snapshot with medication, laboratory, sleep and upcoming appointment summaries.",
        "kind": "read",
        "input": {
          "type": "object",
          "properties": {},
          "required": []
        },
        "output": {
          "type": "object",
          "properties": {
            "fictional": {
              "type": "boolean"
            },
            "patient": {
              "type": "string",
              "maxLength": 80
            },
            "sections": {
              "type": "array",
              "items": {
                "type": "string",
                "maxLength": 400
              },
              "maxItems": 8
            }
          },
          "required": [
            "fictional",
            "patient",
            "sections"
          ]
        }
      },
      {
        "name": "prepare_consultation_summary",
        "description": "Creates and saves a consultation briefing from the bundled fictional patient records, without changing medical data. Select the next appointment.",
        "kind": "write",
        "input": {
          "type": "object",
          "properties": {
            "appointment": {
              "type": "string",
              "maxLength": 4,
              "enum": [
                "next"
              ]
            }
          },
          "required": [
            "appointment"
          ]
        }
      },
      {
        "name": "read_consultation_summary",
        "description": "Reads the latest locally saved consultation briefing, or reports that none exists.",
        "kind": "read",
        "input": {
          "type": "object",
          "properties": {},
          "required": []
        },
        "output": {
          "type": "object",
          "properties": {
            "fictional": {
              "type": "boolean"
            },
            "patient": {
              "type": "string",
              "maxLength": 80
            },
            "status": {
              "type": "string",
              "maxLength": 32
            },
            "sections": {
              "type": "array",
              "items": {
                "type": "string",
                "maxLength": 4000
              },
              "maxItems": 12
            },
            "generatedAt": {
              "type": "string",
              "maxLength": 32
            }
          },
          "required": [
            "fictional",
            "patient",
            "status",
            "sections",
            "generatedAt"
          ]
        }
      },
      {
        "name": "check_medication_interactions",
        "description": "Checks the current fictional medication list or the confirmed oral ibuprofen-warfarin demonstration using the shared referenced safety engine. No prescription changes.",
        "kind": "read",
        "input": {
          "type": "object",
          "properties": {
            "scenario": {
              "type": "string",
              "maxLength": 18,
              "enum": [
                "current",
                "ibuprofen_warfarin"
              ]
            }
          },
          "required": [
            "scenario"
          ]
        },
        "output": {
          "type": "object",
          "properties": {
            "fictional": {
              "type": "boolean"
            },
            "scenario": {
              "type": "string",
              "maxLength": 100
            },
            "status": {
              "type": "string",
              "maxLength": 32
            },
            "complete": {
              "type": "boolean"
            },
            "message": {
              "type": "string",
              "maxLength": 400
            },
            "limitation": {
              "type": "string",
              "maxLength": 500
            },
            "findings": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "type": {
                    "type": "string",
                    "maxLength": 32
                  },
                  "combination": {
                    "type": "string",
                    "maxLength": 120
                  },
                  "explanation": {
                    "type": "string",
                    "maxLength": 600
                  },
                  "referenceTitle": {
                    "type": "string",
                    "maxLength": 160
                  },
                  "referenceUrl": {
                    "type": "string",
                    "maxLength": 400
                  },
                  "referenceSection": {
                    "type": "string",
                    "maxLength": 200
                  },
                  "verifiedAt": {
                    "type": "string",
                    "maxLength": 10
                  },
                  "jurisdiction": {
                    "type": "string",
                    "maxLength": 80
                  },
                  "limitations": {
                    "type": "string",
                    "maxLength": 500
                  }
                },
                "required": [
                  "type",
                  "combination",
                  "explanation",
                  "referenceTitle",
                  "referenceUrl",
                  "referenceSection",
                  "verifiedAt",
                  "jurisdiction",
                  "limitations"
                ]
              },
              "maxItems": 12
            },
            "missing": {
              "type": "array",
              "items": {
                "type": "string",
                "maxLength": 250
              },
              "maxItems": 20
            }
          },
          "required": [
            "fictional",
            "scenario",
            "status",
            "complete",
            "message",
            "limitation",
            "findings",
            "missing"
          ]
        }
      },
      {
        "name": "get_current_medications",
        "description": "Reads confirmed active medication names and ingredient strengths, not prescribed doses.",
        "kind": "read",
        "input": {
          "type": "object",
          "properties": {},
          "required": []
        },
        "output": {
          "type": "object",
          "properties": {
            "fictional": {
              "type": "boolean"
            },
            "medications": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "name": {
                    "type": "string",
                    "maxLength": 80
                  },
                  "strength": {
                    "type": "number"
                  },
                  "unit": {
                    "type": "string",
                    "maxLength": 16
                  },
                  "schedule": {
                    "type": "string",
                    "maxLength": 120
                  }
                },
                "required": [
                  "name",
                  "strength",
                  "unit",
                  "schedule"
                ]
              },
              "maxItems": 10
            }
          },
          "required": [
            "fictional",
            "medications"
          ]
        }
      },
      {
        "name": "get_laboratory_trend",
        "description": "Reads the fictional recorded haemoglobin trend, dates, values and unit.",
        "kind": "read",
        "input": {
          "type": "object",
          "properties": {
            "analyte": {
              "type": "string",
              "maxLength": 10,
              "enum": [
                "hemoglobin"
              ]
            }
          },
          "required": [
            "analyte"
          ]
        },
        "output": {
          "type": "object",
          "properties": {
            "fictional": {
              "type": "boolean"
            },
            "analyte": {
              "type": "string",
              "maxLength": 80
            },
            "measurements": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "date": {
                    "type": "string",
                    "maxLength": 10
                  },
                  "value": {
                    "type": "number"
                  },
                  "unit": {
                    "type": "string",
                    "maxLength": 16
                  }
                },
                "required": [
                  "date",
                  "value",
                  "unit"
                ]
              },
              "maxItems": 20
            },
            "change": {
              "type": "number"
            },
            "source": {
              "type": "string",
              "maxLength": 120
            }
          },
          "required": [
            "fictional",
            "analyte",
            "measurements",
            "change",
            "source"
          ]
        }
      },
      {
        "name": "get_sleep_summary",
        "description": "Reads simulated Samsung Health sleep and snoring observations, not a diagnosis.",
        "kind": "read",
        "input": {
          "type": "object",
          "properties": {},
          "required": []
        },
        "output": {
          "type": "object",
          "properties": {
            "fictional": {
              "type": "boolean"
            },
            "source": {
              "type": "string",
              "maxLength": 80
            },
            "averageMinutes": {
              "type": "number"
            },
            "nights": {
              "type": "number"
            },
            "snoringNights": {
              "type": "number"
            },
            "observedNights": {
              "type": "number"
            },
            "limitation": {
              "type": "string",
              "maxLength": 400
            }
          },
          "required": [
            "fictional",
            "source",
            "averageMinutes",
            "nights",
            "snoringNights",
            "observedNights",
            "limitation"
          ]
        }
      },
      {
        "name": "get_upcoming_appointments",
        "description": "Reads upcoming appointments in the fictional December 2026 demonstration.",
        "kind": "read",
        "input": {
          "type": "object",
          "properties": {},
          "required": []
        },
        "output": {
          "type": "object",
          "properties": {
            "fictional": {
              "type": "boolean"
            },
            "appointments": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "title": {
                    "type": "string",
                    "maxLength": 120
                  },
                  "startsAt": {
                    "type": "string",
                    "maxLength": 32
                  },
                  "location": {
                    "type": "string",
                    "maxLength": 120
                  }
                },
                "required": [
                  "title",
                  "startsAt",
                  "location"
                ]
              },
              "maxItems": 10
            }
          },
          "required": [
            "fictional",
            "appointments"
          ]
        }
      }
    ]
  }
};
