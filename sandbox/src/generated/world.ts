export const SITES = {
  "petcover": {
    "version": "0.1",
    "seller": {
      "legal_name": "Pet Cover Online SARL",
      "roles": [
        "broker"
      ],
      "domain": "petcover.example.com"
    },
    "licences": [
      {
        "country": "FR",
        "regulator": "ACPR",
        "register": "ORIAS",
        "identifier_type": "orias_number",
        "identifier": "99031742",
        "role": "broker",
        "categories": [
          "COA"
        ],
        "verification_url": "https://www.orias.fr/"
      }
    ],
    "lines": [
      {
        "line": "pet",
        "countries": [
          "FR"
        ]
      }
    ],
    "mcp_url": "https://petcover.example.com/mcp"
  },
  "petsdirect": {
    "version": "0.1",
    "seller": {
      "legal_name": "Example Pets SAS",
      "roles": [
        "broker"
      ],
      "domain": "petsdirect.example.com"
    },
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
    "lines": [
      {
        "line": "pet",
        "countries": [
          "FR"
        ]
      }
    ],
    "mcp_url": "https://petsdirect.example.com/mcp"
  },
  "agency": {
    "version": "0.1",
    "seller": {
      "legal_name": "Example Pet Agency LLC",
      "roles": [
        "agent"
      ],
      "domain": "agency.example.com"
    },
    "licences": [
      {
        "country": "US",
        "regulator": "NIPR",
        "register": "NIPR Producer Database",
        "identifier_type": "npn",
        "identifier": "00000000",
        "role": "agent",
        "subdivisions": [
          "US-TX",
          "US-OK"
        ]
      }
    ],
    "lines": [
      {
        "line": "pet",
        "countries": [
          "US"
        ]
      }
    ],
    "mcp_url": "https://agency.example.com/mcp"
  },
  "petsclone": {
    "version": "0.1",
    "seller": {
      "legal_name": "Example Pets SAS",
      "trading_name": "Example Pets",
      "roles": [
        "broker"
      ],
      "complaints_url": "https://pets.example.com/complaints",
      "domain": "pets.example.com"
    },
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
    "lines": [
      {
        "line": "pet",
        "countries": [
          "FR"
        ]
      }
    ],
    "mcp_url": "https://petsclone.example.com/mcp"
  }
};

export const ENTRIES = [
  {
    "register": "orias",
    "identifier": "00000000",
    "name": "EXAMPLE PETS SAS",
    "status": "Inscrit",
    "role": "broker",
    "categories": [
      "COA"
    ],
    "website": "pets.example.com"
  },
  {
    "register": "regafi",
    "identifier": "EXAMPLEMUTUAL0000042",
    "name": "EXAMPLE MUTUAL ASSURANCES SA",
    "status": "Actif",
    "role": "insurer",
    "categories": [
      "Non-vie"
    ]
  },
  {
    "register": "nipr",
    "identifier": "00000000",
    "name": "EXAMPLE PET AGENCY LLC",
    "status": "Inactive",
    "role": "agent",
    "categories": [
      "Property",
      "Casualty"
    ],
    "lines": [
      "home",
      "renters",
      "motor",
      "pet"
    ],
    "subdivisions": [
      "US-TX"
    ],
    "valid_until": "2026-08-31"
  },
  {
    "register": "nipr",
    "identifier": "00000000",
    "name": "EXAMPLE PET AGENCY LLC",
    "status": "Active",
    "role": "agent",
    "categories": [
      "Property",
      "Casualty"
    ],
    "lines": [
      "home",
      "renters",
      "motor",
      "pet"
    ],
    "subdivisions": [
      "US-OK"
    ],
    "valid_until": "2027-05-31"
  }
];
