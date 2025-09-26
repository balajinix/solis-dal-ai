const mockData = {
    "data": {
        "applications": {
          "edges": [
            {
              "node": {
                "id": "6peoVq6pTcGGEvZY4fjkAg",
                "label": "Quote of the Day",
                "optimizations": [
                  {
                    "actions": []
                  },
                  {
                    "actions": [
                      {
                        "displayName": "RECOMMEND",
                        "risk": {
                          "severity": "MINOR",
                          "description": "Underutilized Heap in Application Component /opt/ibm/wlp/bin/tools/ws-server.jar defaultServer [qotd-qrcode (qotd/qotd-qrcode-869b59ff5-9hv6l)]",
                          "importance": 0
                        }
                      },
                      {
                        "displayName": "RECOMMEND",
                        "risk": {
                          "severity": "MINOR",
                          "description": "Underutilized Heap in Application Component /opt/ibm/wlp/bin/tools/ws-server.jar defaultServer [qotd-qrcode (qotd/qotd-qrcode-869b59ff5-9hv6l)]",
                          "importance": 0
                        }
                      },
                      {
                        "displayName": "MANUAL",
                        "risk": {
                          "severity": "MINOR",
                          "description": "Underutilized VCPU Request in Container Spec qotd-image",
                          "importance": 0
                        }
                      },
                      {
                        "displayName": "MANUAL",
                        "risk": {
                          "severity": "CRITICAL",
                          "description": "VCPU Throttling Congestion in Container Spec qotd-engraving",
                          "importance": 0
                        }
                      },
                      {
                        "displayName": "MANUAL",
                        "risk": {
                          "severity": "CRITICAL",
                          "description": "VCPU Throttling Congestion in Container Spec qotd-rating",
                          "importance": 0
                        }
                      }
                    ]
                  },
                  {
                    "actions": [
                      {
                        "displayName": "RECOMMEND",
                        "risk": {
                          "severity": "MINOR",
                          "description": "Underutilized Heap in Application Component /opt/ibm/wlp/bin/tools/ws-server.jar defaultServer [qotd-qrcode (qotd/qotd-qrcode-869b59ff5-9hv6l)]",
                          "importance": 0
                        }
                      },
                      {
                        "displayName": "RECOMMEND",
                        "risk": {
                          "severity": "MINOR",
                          "description": "Underutilized Heap in Application Component /opt/ibm/wlp/bin/tools/ws-server.jar defaultServer [qotd-qrcode (qotd/qotd-qrcode-869b59ff5-9hv6l)]",
                          "importance": 0
                        }
                      },
                      {
                        "displayName": "MANUAL",
                        "risk": {
                          "severity": "MINOR",
                          "description": "Underutilized VCPU Request in Container Spec qotd-image",
                          "importance": 0
                        }
                      },
                      {
                        "displayName": "MANUAL",
                        "risk": {
                          "severity": "CRITICAL",
                          "description": "VCPU Throttling Congestion in Container Spec qotd-engraving",
                          "importance": 0
                        }
                      },
                      {
                        "displayName": "MANUAL",
                        "risk": {
                          "severity": "CRITICAL",
                          "description": "VCPU Throttling Congestion in Container Spec qotd-rating",
                          "importance": 0
                        }
                      }
                    ]
                  }
                ],
                "vulnerabilities": [
                    {
                        "cve": "CVE-2022-1292",
                        "severity": "HIGH",
                        "highest_finding_risk_score": 2,
                        "has_open_tickets": false,
                        "wx_details": "",
                        "wx_recommendation": ""
                        },
                        {
                        "cve": "CVE-2022-2068",
                        "severity": "HIGH",
                        "highest_finding_risk_score": 2,
                        "has_open_tickets": false,
                        "wx_details": "",
                        "wx_recommendation": ""
                        },
                        {
                        "cve": "CVE-2022-37434",
                        "severity": "CRITICAL",
                        "highest_finding_risk_score": 2,
                        "has_open_tickets": false,
                        "wx_details": "",
                        "wx_recommendation": ""
                        }
                ],
                "services": [
                  {
                    "id": "e9d0a9985c2d2a32646a762014fd2d07229de90a",
                    "label": "qotd-web",
                    "technologies": [
                      "nodeJsRuntimePlatform"
                    ],
                    "types": [
                      "HTTP"
                    ],
                    "endpoints": [
                      {
                        "id": "c97HCF5_TT4q22opKB-n-oJu9_c",
                        "label": "Others",
                        "technologies": [
                          "kubernetesService",
                          "nodeJsRuntimePlatform"
                        ],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "vZtRCrPVcobOWF3N_Z8SO934dwE",
                        "label": "GET /random",
                        "technologies": [
                          "kubernetesService",
                          "nodeJsRuntimePlatform"
                        ],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "zWTK39wGORnpfTUiWB83_-4rtkQ",
                        "label": "GET /qrcode/84",
                        "technologies": [
                          "kubernetesService",
                          "nodeJsRuntimePlatform"
                        ],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "UrCkWyMwv5TV7Xj9MsTxIhiyB48",
                        "label": "GET /qrcode/77",
                        "technologies": [
                          "kubernetesService",
                          "nodeJsRuntimePlatform"
                        ],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "st9pu9HbFJMJCtOKe8g6x2tLtl4",
                        "label": "GET /qrcode/47",
                        "technologies": [
                          "kubernetesService",
                          "nodeJsRuntimePlatform"
                        ],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "ACGvl81T9FQLWt1JuX7lA-jMbl8",
                        "label": "GET /qrcode/460",
                        "technologies": [
                          "kubernetesService",
                          "nodeJsRuntimePlatform"
                        ],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "D9CkctJSQLLLwhjSD4Z75XU73AE",
                        "label": "GET /qrcode/404",
                        "technologies": [
                          "kubernetesService",
                          "nodeJsRuntimePlatform"
                        ],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "ikBLqh8kVHFHCxS6oW9BxU4qMSA",
                        "label": "GET /qrcode/392",
                        "technologies": [
                          "kubernetesService",
                          "nodeJsRuntimePlatform"
                        ],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "TjtP0rRPSg9Ff_qms3qOybFbXDE",
                        "label": "GET /qrcode/381",
                        "technologies": [
                          "kubernetesService",
                          "nodeJsRuntimePlatform"
                        ],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "2CNAM6TII6mY_boo2sBKH08VnW0",
                        "label": "GET /qrcode/348",
                        "technologies": [
                          "kubernetesService",
                          "nodeJsRuntimePlatform"
                        ],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      }
                    ]
                  },
                  {
                    "id": "1a354c8c92e61f01c5167d8530f8c36e29f363b1",
                    "label": "qotd-rating",
                    "technologies": [
                      "nodeJsRuntimePlatform"
                    ],
                    "types": [
                      "HTTP"
                    ],
                    "endpoints": [
                      {
                        "id": "BhsRSmYUgAabiYLA7AzQyMmZVhs",
                        "label": "GET /ratings/:id",
                        "technologies": [
                          "kubernetesService",
                          "nodeJsRuntimePlatform"
                        ],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      }
                    ]
                  },
                  {
                    "id": "5208d383dcea2b133c0bbfcdfc400950a32ab52c",
                    "label": "qotd-quote",
                    "technologies": [
                      "nodeJsRuntimePlatform"
                    ],
                    "types": [
                      "HTTP"
                    ],
                    "endpoints": [
                      {
                        "id": "oNHy50sq-jAh0D1ky-Nh9lq19vE",
                        "label": "GET /quotes/:id",
                        "technologies": [
                          "kubernetesService",
                          "nodeJsRuntimePlatform"
                        ],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      }
                    ]
                  },
                  {
                    "id": "fd2f92234d06cee62400535b4fce93651695b452",
                    "label": "qotd-qrcode",
                    "technologies": [
                      "webSphereLibertyApplicationContainer"
                    ],
                    "types": [
                      "HTTP"
                    ],
                    "endpoints": [
                      {
                        "id": "RsiyIdciL_P8IRYlufJ3kFNKzc0",
                        "label": "POST /qotd-qrcode",
                        "technologies": [
                          "kubernetesService",
                          "webSphereLibertyApplicationContainer"
                        ],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      }
                    ]
                  },
                  {
                    "id": "d8476af5a1c85c1f51492ed6ac7c14597e87e308",
                    "label": "qotd-pdf",
                    "technologies": [
                      "nodeJsRuntimePlatform"
                    ],
                    "types": [
                      "HTTP"
                    ],
                    "endpoints": [
                      {
                        "id": "BqR_hs1APXKfsf61-r1ubVXObYU",
                        "label": "GET /pdf/:id",
                        "technologies": [
                          "kubernetesService",
                          "nodeJsRuntimePlatform"
                        ],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      }
                    ]
                  },
                  {
                    "id": "4aae583d9fff06968504a37c5291c0b100cc3c87",
                    "label": "qotd-image",
                    "technologies": [
                      "nodeJsRuntimePlatform"
                    ],
                    "types": [
                      "HTTP"
                    ],
                    "endpoints": [
                      {
                        "id": "Irhg90T-OrZKFxNgBjjVlF_ccoc",
                        "label": "GET /images/:id",
                        "technologies": [
                          "kubernetesService",
                          "nodeJsRuntimePlatform"
                        ],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      }
                    ]
                  },
                  {
                    "id": "283333255c13eb6f50f9ccc1e71cc237e563c522",
                    "label": "qotd-engraving",
                    "technologies": [
                      "nodeJsRuntimePlatform"
                    ],
                    "types": [
                      "HTTP"
                    ],
                    "endpoints": [
                      {
                        "id": "AROpbgCA3OdrKdjzgfvotYSYtKs",
                        "label": "POST /order",
                        "technologies": [
                          "kubernetesService",
                          "nodeJsRuntimePlatform"
                        ],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      }
                    ]
                  },
                  {
                    "id": "048271b0d73170385bcd3597f3dca5eff00e6ffa",
                    "label": "qotd-db.qotd.svc.cluster.local",
                    "technologies": [
                      "mySqlDatabase"
                    ],
                    "types": [
                      "DATABASE"
                    ],
                    "endpoints": [
                      {
                        "id": "KE7xfbP8svh-PZ5CELU70Ux5u5w",
                        "label": "quotes",
                        "technologies": [
                          "mySqlDatabase"
                        ],
                        "type": "DATABASE",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "dK-YD7CnlRR2LxAdMuTcl1e8NF0",
                        "label": "authors",
                        "technologies": [
                          "mySqlDatabase"
                        ],
                        "type": "DATABASE",
                        "syntheticType": "NON_SYNTHETIC"
                      }
                    ]
                  },
                  {
                    "id": "bafe6550b0844833cc30882602316bfc9ebd4e16",
                    "label": "qotd-datapower",
                    "technologies": [],
                    "types": [
                      "HTTP"
                    ],
                    "endpoints": [
                      {
                        "id": "9fiFKGyYaCaI6kmZwQQ9Su2Z6Ag",
                        "label": "Others",
                        "technologies": [],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "QYZWOK6cYgv-ImJeCe7ljbIhhZ4",
                        "label": "GET /random",
                        "technologies": [],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "TagTnT14TGZjRD-A-RwC1kQ0bKQ",
                        "label": "GET /qrcode/84",
                        "technologies": [],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "QCViuMqtejpM6YSJJiDf3tcveIw",
                        "label": "GET /qrcode/77",
                        "technologies": [],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "-s3NjyMKMIaGu5MU6ZmYLitN1GA",
                        "label": "GET /qrcode/47",
                        "technologies": [],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "4tQMa6xg0bFqgSXekuRQ98kVNwE",
                        "label": "GET /qrcode/460",
                        "technologies": [],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "rTQMjTs1BZ1ZYOaR0uE00LQM4FQ",
                        "label": "GET /qrcode/404",
                        "technologies": [],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "YSnpO9i9O4opr_kkDk0QmXQmlnE",
                        "label": "GET /qrcode/392",
                        "technologies": [],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "SSDqcSWNkC8IEH32Rz3UBPF-CB0",
                        "label": "GET /qrcode/381",
                        "technologies": [],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "SFL25NtZAa9QDueKxRs7j-oE8kc",
                        "label": "GET /qrcode/348",
                        "technologies": [],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      }
                    ]
                  },
                  {
                    "id": "99f586edf8f1c7070cf0c7c039eacfd25f8c6207",
                    "label": "qotd-author",
                    "technologies": [
                      "nodeJsRuntimePlatform"
                    ],
                    "types": [
                      "HTTP"
                    ],
                    "endpoints": [
                      {
                        "id": "1JJDMPpIl9ubPlagh9ttcVWafkM",
                        "label": "GET /images/:id",
                        "technologies": [
                          "kubernetesService",
                          "nodeJsRuntimePlatform"
                        ],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      },
                      {
                        "id": "V98UAoMaBuNH0ANwxM7tEk4YgQo",
                        "label": "GET /authors/:id",
                        "technologies": [
                          "kubernetesService",
                          "nodeJsRuntimePlatform"
                        ],
                        "type": "HTTP",
                        "syntheticType": "NON_SYNTHETIC"
                      }
                    ]
                  }
                ]
              }
            }
          ]
        }
      }
}

module.exports = mockData;