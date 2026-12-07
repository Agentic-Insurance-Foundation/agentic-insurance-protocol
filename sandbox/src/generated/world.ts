export const SITES = {
  "petcover": {
    "version": "0.1",
    "seller": {
      "legal_name": "Pet Cover Online Ltd",
      "roles": [
        "broker"
      ],
      "domain": "petcover.example.com"
    },
    "licences": [
      {
        "country": "GB",
        "regulator": "FCA",
        "register": "FCA Register",
        "identifier_type": "fca_frn",
        "identifier": "999317",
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
    "mcp_url": "https://petcover.example.com/mcp"
  },
  "petsdirect": {
    "version": "0.1",
    "seller": {
      "legal_name": "Example Pets Ltd",
      "roles": [
        "broker"
      ],
      "domain": "petsdirect.example.com"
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
      "legal_name": "Example Pets Ltd",
      "trading_name": "Example Pets",
      "roles": [
        "broker"
      ],
      "complaints_url": "https://pets.example.com/complaints",
      "domain": "pets.example.com"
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
    "mcp_url": "https://petsclone.example.com/mcp"
  }
};

export const ENTRIES = [
  {
    "register": "fca",
    "identifier": "100001",
    "name": "Example Pets Ltd",
    "status": "Authorised",
    "role": "broker",
    "categories": [
      "Insurance distribution"
    ],
    "website": "pets.example.com"
  },
  {
    "register": "fca",
    "identifier": "100042",
    "name": "Example Mutual Insurance plc",
    "status": "Authorised",
    "role": "insurer",
    "categories": [
      "Non-life insurance"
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
