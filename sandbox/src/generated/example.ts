export const EXAMPLE_ORIGIN = "https://pets.example.com";

export const TOOLS = {
  "get_quote": {
    "description": "Price a risk. Send every answer you have in each call, with a line and a country from the seller's aip.json. When answers are missing, the result gives the questions as a JSON Schema and the missing answers. When all answers are in, the customer confirms them in a form that the host shows, and only then the result gives the offers, or the reason for no offer. Each offer has a continue_url, where the customer continues on the seller's site to sign and pay. The price of an offer can change after the insurer's checks.",
    "readOnlyHint": true
  }
};

export const AIP_DOCUMENT = {
  "version": "0.1",
  "seller": {
    "legal_name": "Example Pets Ltd",
    "trading_name": "Example Pets",
    "domain": "pets.example.com",
    "roles": [
      "broker"
    ],
    "complaints_url": "https://pets.example.com/complaints"
  },
  "licences": [
    {
      "country": "GB",
      "regulator": "FCA",
      "register": "FCA Register",
      "identifier_type": "fca_frn",
      "identifier": "100001",
      "role": "broker",
      "categories": [
        "Insurance distribution"
      ],
      "verification_url": "https://register.fca.org.uk/"
    }
  ],
  "lines": [
    {
      "line": "pet",
      "countries": [
        "GB"
      ]
    }
  ],
  "mcp_url": "https://pets.example.com/mcp",
  "connectors": [
    {
      "host": "assistant.example.net",
      "url": "https://assistant.example.net/apps/example-pets"
    }
  ]
};

export const ANSWERS_SCHEMA = {
  "type": "object",
  "properties": {
    "line": {
      "type": "string",
      "enum": [
        "pet"
      ],
      "description": "The line of insurance."
    },
    "country": {
      "type": "string",
      "enum": [
        "GB"
      ],
      "description": "Country where the pet lives."
    },
    "postal_code": {
      "type": "string",
      "description": "Postcode where the pet lives."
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
    "line",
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

export const INSTRUCTIONS = "Ask about the pet first, then whether it is insured today. An approximate date of birth is fine.";

export const OFFERS = [
  {
    "offer_id": "of-3c81",
    "product_name": "Example Pets Cover",
    "tier_name": "Essential",
    "provider": {
      "name": "Example Mutual",
      "legal_name": "Example Mutual Insurance plc",
      "role": "insurer",
      "domain": "mutual.example.com",
      "lei": "EXAMPLEMUTUAL0000042",
      "licences": [
        {
          "country": "GB",
          "regulator": "PRA",
          "register": "FCA Register",
          "identifier_type": "fca_frn",
          "identifier": "100042",
          "role": "insurer",
          "verification_url": "https://register.fca.org.uk/"
        }
      ]
    },
    "pricing": {
      "premium": {
        "amount": {
          "amount": "11.90",
          "currency": "GBP"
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
            "key": "vet_fees_per_year",
            "label": "Vet fees per year",
            "limit": {
              "amount": "2000.00",
              "currency": "GBP"
            }
          },
          {
            "key": "time_limit",
            "label": "12 months of cover for each condition"
          }
        ],
        "excess": {
          "amount": "99.00",
          "currency": "GBP"
        },
        "excess_basis": "per_condition",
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
            "days": 14
          },
          {
            "applies_to": "Surgery",
            "days": 14
          }
        ]
      }
    },
    "valid_until": "2026-11-19T23:59:59+00:00",
    "continue_url": "https://pets.example.com/continue/Hq2xK9mVb3RtL0wPz4N8aJ",
    "documents": [
      {
        "type": "ipid",
        "title": "IPID Example Pets Cover",
        "url": "https://pets.example.com/docs/ipid-2026-09.pdf",
        "required_before_commitment": true
      },
      {
        "type": "general_conditions",
        "title": "Policy wording",
        "url": "https://pets.example.com/docs/policy-wording-2026-09.pdf",
        "required_before_commitment": true
      }
    ]
  },
  {
    "offer_id": "of-3c82",
    "product_name": "Example Pets Cover",
    "tier_name": "Complete",
    "provider": {
      "name": "Example Mutual",
      "legal_name": "Example Mutual Insurance plc",
      "role": "insurer",
      "domain": "mutual.example.com",
      "lei": "EXAMPLEMUTUAL0000042",
      "licences": [
        {
          "country": "GB",
          "regulator": "PRA",
          "register": "FCA Register",
          "identifier_type": "fca_frn",
          "identifier": "100042",
          "role": "insurer",
          "verification_url": "https://register.fca.org.uk/"
        }
      ]
    },
    "pricing": {
      "premium": {
        "amount": {
          "amount": "18.40",
          "currency": "GBP"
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
            "key": "vet_fees_per_year",
            "label": "Vet fees per year",
            "limit": {
              "amount": "5000.00",
              "currency": "GBP"
            }
          },
          {
            "key": "time_limit",
            "label": "Lifetime cover for each condition"
          }
        ],
        "excess": {
          "amount": "99.00",
          "currency": "GBP"
        },
        "excess_basis": "per_condition",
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
            "days": 14
          },
          {
            "applies_to": "Surgery",
            "days": 14
          }
        ]
      }
    },
    "valid_until": "2026-11-19T23:59:59+00:00",
    "continue_url": "https://pets.example.com/continue/Vb7nQ1sLx4KpZ9cWm2RtYe",
    "documents": [
      {
        "type": "ipid",
        "title": "IPID Example Pets Cover",
        "url": "https://pets.example.com/docs/ipid-2026-09.pdf",
        "required_before_commitment": true
      },
      {
        "type": "general_conditions",
        "title": "Policy wording",
        "url": "https://pets.example.com/docs/policy-wording-2026-09.pdf",
        "required_before_commitment": true
      }
    ]
  }
];

export const AGE_NO_OFFER = {
  "reason_code": "age_not_accepted",
  "message": "Example Mutual does not start cover for a dog older than 9 years."
};
