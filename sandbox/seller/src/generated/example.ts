// Written by scripts/generate.ts from spec/examples/ and spec/tools.json. Do not edit by hand.

/** The origin of Example Pets in the worked example. The seller puts its own origin in its place. */
export const EXAMPLE_ORIGIN = "https://pets.example.com";

export const TOOLS = {
  "get_distributor": {
    "description": "Who sells: the legal name, the domain, the licences and the AIP settings of this seller. The licences are a claim. Check them with the AIP registry.",
    "readOnlyHint": true
  },
  "list_products": {
    "description": "The products, each with its underwriting scope, its tiers and its documents, and no price. Filter by country, subdivision, line, insured family and kind. Read the conditions of the scope before you ask the customer any question.",
    "readOnlyHint": true
  },
  "quote": {
    "description": "Price a product. Send all the answers you have, even none. When answers are missing, the result gives the questions as a JSON Schema and the missing answers. When all answers are in, the customer confirms them in a form that the host shows, and only then the result gives the offers, or the reason for no offer. The price of an offer can change after the insurer's checks.",
    "readOnlyHint": true
  },
  "submit_application": {
    "description": "Apply for an offer of a complete quote. The server takes the confirmed answers from that quote. Returns the page where the customer reads the documents and approves, then signs and pays. Only the customer can approve: never open or act on that page yourself.",
    "readOnlyHint": false
  },
  "get_application": {
    "description": "Read where an application of this server is: waiting for the customer, approved, refused or expired. Send the application_id and the application_key of submit_application.",
    "readOnlyHint": true
  }
};

export const DISTRIBUTOR = {
  "legal_name": "Example Pets SAS",
  "trading_name": "Example Pets",
  "domain": "pets.example.com",
  "roles": [
    "broker"
  ],
  "licences": [
    {
      "country": "FR",
      "regulator": "ACPR",
      "register": "ORIAS",
      "identifier_type": "orias_number",
      "identifier": "00000000",
      "role": "broker",
      "categories": [
        "COA"
      ],
      "verification_url": "https://www.orias.fr/"
    }
  ],
  "countries": [
    "FR"
  ],
  "complaints_url": "https://pets.example.com/complaints",
  "aip": {
    "version": "0.1",
    "conformance_level": 3,
    "lines": [
      "pet"
    ],
    "countries": [
      "FR"
    ]
  }
};

export const PRODUCTS = [
  {
    "product_id": "pet-fr-essentiel",
    "name": "Essentiel",
    "line": "pet",
    "provider": {
      "name": "Example Mutual",
      "legal_name": "Example Mutual Assurances SA",
      "role": "insurer",
      "domain": "mutual.example.com",
      "lei": "EXAMPLEMUTUAL0000042",
      "licences": [
        {
          "country": "FR",
          "regulator": "ACPR",
          "register": "REGAFI",
          "identifier_type": "lei",
          "identifier": "EXAMPLEMUTUAL0000042",
          "role": "insurer",
          "verification_url": "https://www.regafi.fr/"
        }
      ]
    },
    "underwriting_scope": {
      "geography": {
        "countries": [
          "FR"
        ]
      },
      "insured": [
        {
          "family": "pet",
          "kinds": [
            "cat",
            "dog"
          ]
        }
      ],
      "conditions": [
        "The pet lives with the subscriber, in France.",
        "The pet is identified by a microchip or a tattoo.",
        "Not for a dog of category 1 or 2 under French law (attack, guard and defence dogs).",
        "Not for a pet kept for breeding or for professional use."
      ]
    },
    "summary": "Pays back the vet costs of a cat or a dog after an accident or an illness, at 70% or 90%.",
    "tiers": [
      {
        "key": "essentiel-70",
        "name": "Essentiel 70",
        "summary": "70% of the vet costs, up to 1,500 EUR a year.",
        "cover": {
          "included": [
            "Accident",
            "Illness",
            "Surgery"
          ],
          "limits": [
            {
              "key": "vet_costs_per_year",
              "label": "Vet costs per year",
              "limit": {
                "amount": "1500.00",
                "currency": "EUR"
              },
              "reimbursement_rate": 0.7
            }
          ],
          "excess": {
            "amount": "0.00",
            "currency": "EUR"
          },
          "main_exclusions": [
            "Pre-existing conditions"
          ],
          "waiting_periods": [
            {
              "applies_to": "Accident",
              "days": 0
            },
            {
              "applies_to": "Illness",
              "days": 45
            },
            {
              "applies_to": "Surgery",
              "days": 45
            }
          ]
        }
      },
      {
        "key": "essentiel-90",
        "name": "Essentiel 90",
        "summary": "90% of the vet costs, up to 2,500 EUR a year.",
        "cover": {
          "included": [
            "Accident",
            "Illness",
            "Surgery"
          ],
          "limits": [
            {
              "key": "vet_costs_per_year",
              "label": "Vet costs per year",
              "limit": {
                "amount": "2500.00",
                "currency": "EUR"
              },
              "reimbursement_rate": 0.9
            }
          ],
          "excess": {
            "amount": "0.00",
            "currency": "EUR"
          },
          "main_exclusions": [
            "Pre-existing conditions"
          ],
          "waiting_periods": [
            {
              "applies_to": "Accident",
              "days": 0
            },
            {
              "applies_to": "Illness",
              "days": 45
            },
            {
              "applies_to": "Surgery",
              "days": 45
            }
          ]
        }
      }
    ],
    "options": [
      {
        "key": "prevention",
        "label": "Forfait prévention",
        "price": {
          "amount": {
            "amount": "3.00",
            "currency": "EUR"
          },
          "period": "month",
          "taxes_included": true
        }
      }
    ],
    "documents": [
      {
        "type": "ipid",
        "title": "IPID Example Pets Essentiel",
        "url": "https://pets.example.com/docs/ipid-essentiel-2026-09.pdf",
        "required_before_commitment": true
      },
      {
        "type": "general_conditions",
        "title": "Conditions générales",
        "url": "https://pets.example.com/docs/cg-2026-09.pdf",
        "required_before_commitment": true
      }
    ]
  }
];

export const ANSWERS_SCHEMA = {
  "type": "object",
  "properties": {
    "country": {
      "type": "string",
      "pattern": "^[A-Z]{2}$",
      "description": "Country where the pet lives."
    },
    "postal_code": {
      "type": "string",
      "description": "Postal code where the pet lives."
    },
    "species": {
      "type": "string",
      "enum": [
        "dog",
        "cat"
      ],
      "description": "Is the pet a cat or a dog?"
    },
    "pet_name": {
      "type": "string",
      "description": "Name of the pet."
    },
    "breed": {
      "type": "string",
      "description": "Breed of the pet."
    },
    "sex": {
      "type": "string",
      "enum": [
        "female",
        "male"
      ],
      "description": "Sex of the pet."
    },
    "is_neutered": {
      "type": "boolean",
      "description": "Is the pet neutered or spayed?"
    },
    "date_of_birth": {
      "type": "string",
      "format": "date",
      "description": "Date of birth of the pet. An approximate date is fine."
    },
    "lifestyle": {
      "type": "string",
      "enum": [
        "indoor",
        "outdoor"
      ],
      "description": "Does the pet go outside?"
    },
    "currently_insured": {
      "type": "boolean",
      "description": "Is the pet insured with another company today?"
    }
  },
  "required": [
    "country",
    "postal_code",
    "species",
    "pet_name",
    "breed",
    "sex",
    "is_neutered",
    "date_of_birth",
    "currently_insured"
  ]
};

export const OFFERS = [
  {
    "offer_id": "of-3c81",
    "product_id": "pet-fr-essentiel",
    "tier": "essentiel-70",
    "provider": {
      "name": "Example Mutual",
      "legal_name": "Example Mutual Assurances SA",
      "role": "insurer",
      "domain": "mutual.example.com",
      "lei": "EXAMPLEMUTUAL0000042",
      "licences": [
        {
          "country": "FR",
          "regulator": "ACPR",
          "register": "REGAFI",
          "identifier_type": "lei",
          "identifier": "EXAMPLEMUTUAL0000042",
          "role": "insurer",
          "verification_url": "https://www.regafi.fr/"
        }
      ]
    },
    "pricing": {
      "premium": {
        "amount": {
          "amount": "14.90",
          "currency": "EUR"
        },
        "period": "month",
        "taxes_included": true
      },
      "fees": [],
      "cover": {
        "included": [
          "Accident",
          "Illness",
          "Surgery"
        ],
        "limits": [
          {
            "key": "vet_costs_per_year",
            "label": "Vet costs per year",
            "limit": {
              "amount": "1500.00",
              "currency": "EUR"
            },
            "reimbursement_rate": 0.7
          }
        ],
        "excess": {
          "amount": "0.00",
          "currency": "EUR"
        },
        "main_exclusions": [
          "Pre-existing conditions"
        ],
        "waiting_periods": [
          {
            "applies_to": "Accident",
            "days": 0
          },
          {
            "applies_to": "Illness",
            "days": 45
          },
          {
            "applies_to": "Surgery",
            "days": 45
          }
        ]
      }
    },
    "valid_until": "2026-11-19T23:59:59+01:00",
    "handoff_url": "https://pets.example.com/q/of-3c81",
    "documents": [
      {
        "type": "ipid",
        "title": "IPID Example Pets Essentiel",
        "url": "https://pets.example.com/docs/ipid-essentiel-2026-09.pdf",
        "required_before_commitment": true
      },
      {
        "type": "general_conditions",
        "title": "Conditions générales",
        "url": "https://pets.example.com/docs/cg-2026-09.pdf",
        "required_before_commitment": true
      }
    ]
  },
  {
    "offer_id": "of-3c82",
    "product_id": "pet-fr-essentiel",
    "tier": "essentiel-90",
    "provider": {
      "name": "Example Mutual",
      "legal_name": "Example Mutual Assurances SA",
      "role": "insurer",
      "domain": "mutual.example.com",
      "lei": "EXAMPLEMUTUAL0000042",
      "licences": [
        {
          "country": "FR",
          "regulator": "ACPR",
          "register": "REGAFI",
          "identifier_type": "lei",
          "identifier": "EXAMPLEMUTUAL0000042",
          "role": "insurer",
          "verification_url": "https://www.regafi.fr/"
        }
      ]
    },
    "pricing": {
      "premium": {
        "amount": {
          "amount": "21.40",
          "currency": "EUR"
        },
        "period": "month",
        "taxes_included": true
      },
      "fees": [],
      "cover": {
        "included": [
          "Accident",
          "Illness",
          "Surgery"
        ],
        "limits": [
          {
            "key": "vet_costs_per_year",
            "label": "Vet costs per year",
            "limit": {
              "amount": "2500.00",
              "currency": "EUR"
            },
            "reimbursement_rate": 0.9
          }
        ],
        "excess": {
          "amount": "0.00",
          "currency": "EUR"
        },
        "main_exclusions": [
          "Pre-existing conditions"
        ],
        "waiting_periods": [
          {
            "applies_to": "Accident",
            "days": 0
          },
          {
            "applies_to": "Illness",
            "days": 45
          },
          {
            "applies_to": "Surgery",
            "days": 45
          }
        ]
      }
    },
    "valid_until": "2026-11-19T23:59:59+01:00",
    "handoff_url": "https://pets.example.com/q/of-3c82",
    "documents": [
      {
        "type": "ipid",
        "title": "IPID Example Pets Essentiel",
        "url": "https://pets.example.com/docs/ipid-essentiel-2026-09.pdf",
        "required_before_commitment": true
      },
      {
        "type": "general_conditions",
        "title": "Conditions générales",
        "url": "https://pets.example.com/docs/cg-2026-09.pdf",
        "required_before_commitment": true
      }
    ]
  }
];

export const AGE_NO_OFFER = {
  "reason_code": "age_not_accepted",
  "message": "Example Mutual does not start cover for a dog older than 9 years."
};
