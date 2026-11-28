// Generated from target/idl/lintel.json
const idl = {
 "address": "62hPTcWufHnMoCPPcspxV3agb26UfL4eqVUZYKvgLdXL",
 "metadata": {
  "name": "lintel",
  "version": "0.1.0",
  "spec": "0.1.0",
  "description": "Created with Anchor"
 },
 "instructions": [
  {
   "name": "approve_stage",
   "docs": [
    "Inspector approves the stage. Only possible once the AI check has passed."
   ],
   "discriminator": [
    157,
    71,
    79,
    106,
    104,
    156,
    167,
    157
   ],
   "accounts": [
    {
     "name": "authority",
     "writable": true,
     "signer": true
    },
    {
     "name": "project",
     "writable": true
    },
    {
     "name": "builder",
     "relations": [
      "project"
     ]
    },
    {
     "name": "mint",
     "relations": [
      "project"
     ]
    },
    {
     "name": "vault",
     "writable": true,
     "pda": {
      "seeds": [
       {
        "kind": "account",
        "path": "project"
       },
       {
        "kind": "account",
        "path": "token_program"
       },
       {
        "kind": "account",
        "path": "mint"
       }
      ],
      "program": {
       "kind": "const",
       "value": [
        140,
        151,
        37,
        143,
        78,
        36,
        137,
        241,
        187,
        61,
        16,
        41,
        20,
        142,
        13,
        131,
        11,
        90,
        19,
        153,
        218,
        255,
        16,
        132,
        4,
        142,
        123,
        216,
        219,
        233,
        248,
        89
       ]
      }
     }
    },
    {
     "name": "builder_ata",
     "writable": true,
     "pda": {
      "seeds": [
       {
        "kind": "account",
        "path": "builder"
       },
       {
        "kind": "account",
        "path": "token_program"
       },
       {
        "kind": "account",
        "path": "mint"
       }
      ],
      "program": {
       "kind": "const",
       "value": [
        140,
        151,
        37,
        143,
        78,
        36,
        137,
        241,
        187,
        61,
        16,
        41,
        20,
        142,
        13,
        131,
        11,
        90,
        19,
        153,
        218,
        255,
        16,
        132,
        4,
        142,
        123,
        216,
        219,
        233,
        248,
        89
       ]
      }
     }
    },
    {
     "name": "token_program"
    },
    {
     "name": "associated_token_program",
     "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
    },
    {
     "name": "system_program",
     "address": "11111111111111111111111111111111"
    }
   ],
   "args": [
    {
     "name": "stage_index",
     "type": "u8"
    }
   ]
  },
  {
   "name": "create_project",
   "docs": [
    "Funder creates a build, sets its stages and locks the full budget in the vault."
   ],
   "discriminator": [
    148,
    219,
    181,
    42,
    221,
    114,
    145,
    190
   ],
   "accounts": [
    {
     "name": "funder",
     "writable": true,
     "signer": true
    },
    {
     "name": "builder"
    },
    {
     "name": "inspector"
    },
    {
     "name": "attestor"
    },
    {
     "name": "project",
     "writable": true,
     "pda": {
      "seeds": [
       {
        "kind": "const",
        "value": [
         112,
         114,
         111,
         106,
         101,
         99,
         116
        ]
       },
       {
        "kind": "account",
        "path": "funder"
       },
       {
        "kind": "arg",
        "path": "project_id"
       }
      ]
     }
    },
    {
     "name": "mint"
    },
    {
     "name": "funder_ata",
     "writable": true,
     "pda": {
      "seeds": [
       {
        "kind": "account",
        "path": "funder"
       },
       {
        "kind": "account",
        "path": "token_program"
       },
       {
        "kind": "account",
        "path": "mint"
       }
      ],
      "program": {
       "kind": "const",
       "value": [
        140,
        151,
        37,
        143,
        78,
        36,
        137,
        241,
        187,
        61,
        16,
        41,
        20,
        142,
        13,
        131,
        11,
        90,
        19,
        153,
        218,
        255,
        16,
        132,
        4,
        142,
        123,
        216,
        219,
        233,
        248,
        89
       ]
      }
     }
    },
    {
     "name": "vault",
     "writable": true,
     "pda": {
      "seeds": [
       {
        "kind": "account",
        "path": "project"
       },
       {
        "kind": "account",
        "path": "token_program"
       },
       {
        "kind": "account",
        "path": "mint"
       }
      ],
      "program": {
       "kind": "const",
       "value": [
        140,
        151,
        37,
        143,
        78,
        36,
        137,
        241,
        187,
        61,
        16,
        41,
        20,
        142,
        13,
        131,
        11,
        90,
        19,
        153,
        218,
        255,
        16,
        132,
        4,
        142,
        123,
        216,
        219,
        233,
        248,
        89
       ]
      }
     }
    },
    {
     "name": "token_program"
    },
    {
     "name": "associated_token_program",
     "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
    },
    {
     "name": "system_program",
     "address": "11111111111111111111111111111111"
    }
   ],
   "args": [
    {
     "name": "project_id",
     "type": "u64"
    },
    {
     "name": "metadata_hash",
     "type": {
      "array": [
       "u8",
       32
      ]
     }
    },
    {
     "name": "stages",
     "type": {
      "vec": {
       "defined": {
        "name": "StageInput"
       }
      }
     }
    }
   ]
  },
  {
   "name": "funder_release",
   "docs": [
    "Funder releases the stage themselves, whatever the AI said (it is their money)."
   ],
   "discriminator": [
    122,
    168,
    32,
    112,
    94,
    121,
    20,
    187
   ],
   "accounts": [
    {
     "name": "authority",
     "writable": true,
     "signer": true
    },
    {
     "name": "project",
     "writable": true
    },
    {
     "name": "builder",
     "relations": [
      "project"
     ]
    },
    {
     "name": "mint",
     "relations": [
      "project"
     ]
    },
    {
     "name": "vault",
     "writable": true,
     "pda": {
      "seeds": [
       {
        "kind": "account",
        "path": "project"
       },
       {
        "kind": "account",
        "path": "token_program"
       },
       {
        "kind": "account",
        "path": "mint"
       }
      ],
      "program": {
       "kind": "const",
       "value": [
        140,
        151,
        37,
        143,
        78,
        36,
        137,
        241,
        187,
        61,
        16,
        41,
        20,
        142,
        13,
        131,
        11,
        90,
        19,
        153,
        218,
        255,
        16,
        132,
        4,
        142,
        123,
        216,
        219,
        233,
        248,
        89
       ]
      }
     }
    },
    {
     "name": "builder_ata",
     "writable": true,
     "pda": {
      "seeds": [
       {
        "kind": "account",
        "path": "builder"
       },
       {
        "kind": "account",
        "path": "token_program"
       },
       {
        "kind": "account",
        "path": "mint"
       }
      ],
      "program": {
       "kind": "const",
       "value": [
        140,
        151,
        37,
        143,
        78,
        36,
        137,
        241,
        187,
        61,
        16,
        41,
        20,
        142,
        13,
        131,
        11,
        90,
        19,
        153,
        218,
        255,
        16,
        132,
        4,
        142,
        123,
        216,
        219,
        233,
        248,
        89
       ]
      }
     }
    },
    {
     "name": "token_program"
    },
    {
     "name": "associated_token_program",
     "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
    },
    {
     "name": "system_program",
     "address": "11111111111111111111111111111111"
    }
   ],
   "args": [
    {
     "name": "stage_index",
     "type": "u8"
    }
   ]
  },
  {
   "name": "reclaim",
   "docs": [
    "After the current stage misses its deadline, the funder takes back everything unpaid."
   ],
   "discriminator": [
    44,
    177,
    236,
    249,
    145,
    109,
    163,
    186
   ],
   "accounts": [
    {
     "name": "funder",
     "writable": true,
     "signer": true,
     "relations": [
      "project"
     ]
    },
    {
     "name": "project",
     "writable": true
    },
    {
     "name": "mint",
     "relations": [
      "project"
     ]
    },
    {
     "name": "vault",
     "writable": true,
     "pda": {
      "seeds": [
       {
        "kind": "account",
        "path": "project"
       },
       {
        "kind": "account",
        "path": "token_program"
       },
       {
        "kind": "account",
        "path": "mint"
       }
      ],
      "program": {
       "kind": "const",
       "value": [
        140,
        151,
        37,
        143,
        78,
        36,
        137,
        241,
        187,
        61,
        16,
        41,
        20,
        142,
        13,
        131,
        11,
        90,
        19,
        153,
        218,
        255,
        16,
        132,
        4,
        142,
        123,
        216,
        219,
        233,
        248,
        89
       ]
      }
     }
    },
    {
     "name": "funder_ata",
     "writable": true,
     "pda": {
      "seeds": [
       {
        "kind": "account",
        "path": "funder"
       },
       {
        "kind": "account",
        "path": "token_program"
       },
       {
        "kind": "account",
        "path": "mint"
       }
      ],
      "program": {
       "kind": "const",
       "value": [
        140,
        151,
        37,
        143,
        78,
        36,
        137,
        241,
        187,
        61,
        16,
        41,
        20,
        142,
        13,
        131,
        11,
        90,
        19,
        153,
        218,
        255,
        16,
        132,
        4,
        142,
        123,
        216,
        219,
        233,
        248,
        89
       ]
      }
     }
    },
    {
     "name": "token_program"
    },
    {
     "name": "associated_token_program",
     "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
    },
    {
     "name": "system_program",
     "address": "11111111111111111111111111111111"
    }
   ],
   "args": []
  },
  {
   "name": "record_ai_check",
   "docs": [
    "The AI checking service records its verdict on the exact evidence it checked."
   ],
   "discriminator": [
    192,
    251,
    209,
    9,
    92,
    5,
    103,
    136
   ],
   "accounts": [
    {
     "name": "attestor",
     "signer": true,
     "relations": [
      "project"
     ]
    },
    {
     "name": "project",
     "writable": true
    }
   ],
   "args": [
    {
     "name": "stage_index",
     "type": "u8"
    },
    {
     "name": "evidence_hash",
     "type": {
      "array": [
       "u8",
       32
      ]
     }
    },
    {
     "name": "verdict",
     "type": {
      "defined": {
       "name": "AiVerdict"
      }
     }
    },
    {
     "name": "report_hash",
     "type": {
      "array": [
       "u8",
       32
      ]
     }
    }
   ]
  },
  {
   "name": "reject_stage",
   "docs": [
    "Inspector or funder sends the evidence back. The builder can resubmit before the deadline."
   ],
   "discriminator": [
    75,
    183,
    82,
    137,
    136,
    76,
    252,
    155
   ],
   "accounts": [
    {
     "name": "authority",
     "signer": true
    },
    {
     "name": "project",
     "writable": true
    }
   ],
   "args": [
    {
     "name": "stage_index",
     "type": "u8"
    },
    {
     "name": "reason_hash",
     "type": {
      "array": [
       "u8",
       32
      ]
     }
    }
   ]
  },
  {
   "name": "submit_evidence",
   "docs": [
    "Builder posts the fingerprint of the evidence for the current stage."
   ],
   "discriminator": [
    12,
    169,
    228,
    194,
    229,
    31,
    44,
    39
   ],
   "accounts": [
    {
     "name": "builder",
     "signer": true,
     "relations": [
      "project"
     ]
    },
    {
     "name": "project",
     "writable": true
    }
   ],
   "args": [
    {
     "name": "stage_index",
     "type": "u8"
    },
    {
     "name": "evidence_hash",
     "type": {
      "array": [
       "u8",
       32
      ]
     }
    }
   ]
  }
 ],
 "accounts": [
  {
   "name": "Project",
   "discriminator": [
    205,
    168,
    189,
    202,
    181,
    247,
    142,
    19
   ]
  }
 ],
 "events": [
  {
   "name": "AiChecked",
   "discriminator": [
    198,
    228,
    138,
    116,
    144,
    230,
    56,
    64
   ]
  },
  {
   "name": "EvidenceSubmitted",
   "discriminator": [
    13,
    123,
    197,
    44,
    231,
    117,
    168,
    53
   ]
  },
  {
   "name": "ProjectCreated",
   "discriminator": [
    192,
    10,
    163,
    29,
    185,
    31,
    67,
    168
   ]
  },
  {
   "name": "Reclaimed",
   "discriminator": [
    230,
    25,
    32,
    135,
    40,
    167,
    137,
    130
   ]
  },
  {
   "name": "StageRejected",
   "discriminator": [
    116,
    31,
    216,
    207,
    23,
    175,
    156,
    208
   ]
  },
  {
   "name": "StageReleased",
   "discriminator": [
    190,
    255,
    95,
    28,
    58,
    244,
    94,
    148
   ]
  }
 ],
 "errors": [
  {
   "code": 6000,
   "name": "BadStageCount",
   "msg": "A project needs between 1 and 8 stages"
  },
  {
   "code": 6001,
   "name": "ZeroAmount",
   "msg": "Every stage needs an amount above zero"
  },
  {
   "code": 6002,
   "name": "BadDeadline",
   "msg": "Stage deadlines must be in the future and in order"
  },
  {
   "code": 6003,
   "name": "RolesOverlap",
   "msg": "Funder, builder and inspector must be three different keys"
  },
  {
   "code": 6004,
   "name": "Overflow",
   "msg": "Amount overflow"
  },
  {
   "code": 6005,
   "name": "NotActive",
   "msg": "This project is no longer active"
  },
  {
   "code": 6006,
   "name": "NotCurrentStage",
   "msg": "Only the current stage can be worked on"
  },
  {
   "code": 6007,
   "name": "NotAwaitingEvidence",
   "msg": "This stage is not waiting for evidence"
  },
  {
   "code": 6008,
   "name": "NotSubmitted",
   "msg": "This stage has no evidence waiting for review"
  },
  {
   "code": 6009,
   "name": "DeadlinePassed",
   "msg": "The stage deadline has passed"
  },
  {
   "code": 6010,
   "name": "DeadlineNotPassed",
   "msg": "The stage deadline has not passed yet"
  },
  {
   "code": 6011,
   "name": "AiNotPassed",
   "msg": "The AI check has not passed for this evidence"
  },
  {
   "code": 6012,
   "name": "EvidenceMismatch",
   "msg": "The verdict does not match the evidence currently on chain"
  },
  {
   "code": 6013,
   "name": "BadVerdict",
   "msg": "Verdict must be Pass or Flagged"
  },
  {
   "code": 6014,
   "name": "Unauthorized",
   "msg": "Signer is not allowed to do this"
  }
 ],
 "types": [
  {
   "name": "AiChecked",
   "type": {
    "kind": "struct",
    "fields": [
     {
      "name": "project",
      "type": "pubkey"
     },
     {
      "name": "stage",
      "type": "u8"
     },
     {
      "name": "verdict",
      "type": {
       "defined": {
        "name": "AiVerdict"
       }
      }
     },
     {
      "name": "report_hash",
      "type": {
       "array": [
        "u8",
        32
       ]
      }
     }
    ]
   }
  },
  {
   "name": "AiVerdict",
   "type": {
    "kind": "enum",
    "variants": [
     {
      "name": "None"
     },
     {
      "name": "Pass"
     },
     {
      "name": "Flagged"
     }
    ]
   }
  },
  {
   "name": "EvidenceSubmitted",
   "type": {
    "kind": "struct",
    "fields": [
     {
      "name": "project",
      "type": "pubkey"
     },
     {
      "name": "stage",
      "type": "u8"
     },
     {
      "name": "evidence_hash",
      "type": {
       "array": [
        "u8",
        32
       ]
      }
     },
     {
      "name": "attempt",
      "type": "u8"
     }
    ]
   }
  },
  {
   "name": "Project",
   "type": {
    "kind": "struct",
    "fields": [
     {
      "name": "funder",
      "type": "pubkey"
     },
     {
      "name": "builder",
      "type": "pubkey"
     },
     {
      "name": "inspector",
      "type": "pubkey"
     },
     {
      "name": "attestor",
      "docs": [
       "Key of the AI checking service allowed to record verdicts on this project."
      ],
      "type": "pubkey"
     },
     {
      "name": "mint",
      "type": "pubkey"
     },
     {
      "name": "project_id",
      "type": "u64"
     },
     {
      "name": "metadata_hash",
      "docs": [
       "sha256 of the off-chain project brief (title, address, plan, stage descriptions)."
      ],
      "type": {
       "array": [
        "u8",
        32
       ]
      }
     },
     {
      "name": "total",
      "type": "u64"
     },
     {
      "name": "released",
      "type": "u64"
     },
     {
      "name": "refunded",
      "type": "u64"
     },
     {
      "name": "current_stage",
      "type": "u8"
     },
     {
      "name": "status",
      "type": {
       "defined": {
        "name": "ProjectStatus"
       }
      }
     },
     {
      "name": "created_at",
      "type": "i64"
     },
     {
      "name": "bump",
      "type": "u8"
     },
     {
      "name": "stages",
      "type": {
       "vec": {
        "defined": {
         "name": "Stage"
        }
       }
      }
     }
    ]
   }
  },
  {
   "name": "ProjectCreated",
   "type": {
    "kind": "struct",
    "fields": [
     {
      "name": "project",
      "type": "pubkey"
     },
     {
      "name": "funder",
      "type": "pubkey"
     },
     {
      "name": "builder",
      "type": "pubkey"
     },
     {
      "name": "inspector",
      "type": "pubkey"
     },
     {
      "name": "total",
      "type": "u64"
     },
     {
      "name": "stages",
      "type": "u8"
     }
    ]
   }
  },
  {
   "name": "ProjectStatus",
   "type": {
    "kind": "enum",
    "variants": [
     {
      "name": "Active"
     },
     {
      "name": "Completed"
     },
     {
      "name": "Reclaimed"
     }
    ]
   }
  },
  {
   "name": "Reclaimed",
   "type": {
    "kind": "struct",
    "fields": [
     {
      "name": "project",
      "type": "pubkey"
     },
     {
      "name": "amount",
      "type": "u64"
     },
     {
      "name": "from_stage",
      "type": "u8"
     }
    ]
   }
  },
  {
   "name": "Stage",
   "type": {
    "kind": "struct",
    "fields": [
     {
      "name": "amount",
      "docs": [
       "Token amount (base units) locked for this stage."
      ],
      "type": "u64"
     },
     {
      "name": "deadline",
      "docs": [
       "Unix time by which this stage must be released, or the funder may reclaim."
      ],
      "type": "i64"
     },
     {
      "name": "status",
      "type": {
       "defined": {
        "name": "StageStatus"
       }
      }
     },
     {
      "name": "evidence_hash",
      "docs": [
       "sha256 of the evidence bundle (photos + manifest) the builder submitted."
      ],
      "type": {
       "array": [
        "u8",
        32
       ]
      }
     },
     {
      "name": "submitted_at",
      "type": "i64"
     },
     {
      "name": "ai_verdict",
      "type": {
       "defined": {
        "name": "AiVerdict"
       }
      }
     },
     {
      "name": "ai_report_hash",
      "docs": [
       "sha256 of the AI report stored off-chain, so anyone can check it was not edited."
      ],
      "type": {
       "array": [
        "u8",
        32
       ]
      }
     },
     {
      "name": "attempts",
      "docs": [
       "How many times evidence was submitted for this stage."
      ],
      "type": "u8"
     },
     {
      "name": "settled_at",
      "type": "i64"
     }
    ]
   }
  },
  {
   "name": "StageInput",
   "type": {
    "kind": "struct",
    "fields": [
     {
      "name": "amount",
      "type": "u64"
     },
     {
      "name": "deadline",
      "type": "i64"
     }
    ]
   }
  },
  {
   "name": "StageRejected",
   "type": {
    "kind": "struct",
    "fields": [
     {
      "name": "project",
      "type": "pubkey"
     },
     {
      "name": "stage",
      "type": "u8"
     },
     {
      "name": "by",
      "type": "pubkey"
     },
     {
      "name": "reason_hash",
      "type": {
       "array": [
        "u8",
        32
       ]
      }
     }
    ]
   }
  },
  {
   "name": "StageReleased",
   "type": {
    "kind": "struct",
    "fields": [
     {
      "name": "project",
      "type": "pubkey"
     },
     {
      "name": "stage",
      "type": "u8"
     },
     {
      "name": "amount",
      "type": "u64"
     },
     {
      "name": "by_funder",
      "type": "bool"
     },
     {
      "name": "completed",
      "type": "bool"
     }
    ]
   }
  },
  {
   "name": "StageStatus",
   "type": {
    "kind": "enum",
    "variants": [
     {
      "name": "Pending"
     },
     {
      "name": "Submitted"
     },
     {
      "name": "Rejected"
     },
     {
      "name": "Released"
     },
     {
      "name": "Refunded"
     }
    ]
   }
  }
 ]
} as const;
export default idl;
