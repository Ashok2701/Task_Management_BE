# TEMA NEXUS – request and response examples

Recorded from the running API (`npm run docs:examples`), with test data. Long lists are cut to two rows.
All calls need `Authorization: Bearer <accessToken>`.

## PUT /employees/{id}/scrum-teams

`PUT /api/v1/employees/688c6f5d-3fc9-46cc-8820-ea6fc1e4dd08/scrum-teams`

Request

```json
{
  "team_ids": [
    "c82e8391-aac4-4039-9756-dd6a055d1e11"
  ]
}
```

Response 200

```json
{
  "data": {
    "employee_id": "688c6f5d-3fc9-46cc-8820-ea6fc1e4dd08",
    "has_scrum_master_role": true,
    "teams": [
      {
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "team_name": "Full Stack"
      }
    ]
  }
}
```

## POST /tasks

`POST /api/v1/tasks`

Request

```json
{
  "task_title": "Coke invoice export",
  "task_description": "Invoices from X3 must reach the portal",
  "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
  "project_id": "a0999e1c-34e0-403d-9e14-ea061e53cb24",
  "assigned_to": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
  "reviewer_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
  "priority": "High",
  "task_date": "2026-12-17",
  "due_date": "2026-12-22",
  "estimated_hours": 16
}
```

Response 201

```json
{
  "data": {
    "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
    "task_number": "TSK-0000010",
    "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
    "project_id": "a0999e1c-34e0-403d-9e14-ea061e53cb24",
    "task_title": "Coke invoice export",
    "task_description": "Invoices from X3 must reach the portal",
    "task_category": "Other",
    "created_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "assigned_to": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "assigned_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
    "task_date": "2026-12-17T00:00:00.000Z",
    "due_date": "2026-12-22T00:00:00.000Z",
    "priority": "High",
    "status": "Assigned",
    "percentage_completed": 0,
    "is_blocked": false,
    "blocker_reason": null,
    "dependency_available": true,
    "source": "Manual",
    "actual_completion_date": null,
    "tested_by": null,
    "tested_at": null,
    "closed_by": null,
    "closed_at": null,
    "legacy_visible": null,
    "legacy_constant": null,
    "legacy_reason": null,
    "created_at": "2026-12-23T07:59:33.881Z",
    "updated_at": "2026-12-23T07:59:33.881Z",
    "deleted_at": null,
    "reviewer_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
    "planning": {
      "estimated_hours": 16,
      "remaining_hours": null,
      "expected_completion_date": null,
      "next_action": null,
      "updated_at": "2026-12-23T07:59:33.890Z"
    },
    "client": {
      "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
      "client_code": "COKE",
      "client_name": "Coke"
    },
    "project": {
      "project_id": "a0999e1c-34e0-403d-9e14-ea061e53cb24",
      "project_code": "COKE-ERP",
      "project_name": "Coke ERP"
    },
    "team": {
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
      "team_name": "Full Stack"
    },
    "creator": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "assignee": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "reviewer": {
      "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
      "employee_name": "FS Lead",
      "employee_code": "T0005",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "_count": {
      "task_dependencies": 0,
      "issues": 0,
      "task_attachments": 0,
      "task_updates": 0,
      "task_comments": 0
    },
    "assigner": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "9aee6cf7-9bcf-4141-ae68-e36bfdaecd1c",
        "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "assigned_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "assigned_at": "2026-12-23T07:59:33.883Z",
        "unassigned_at": null,
        "assignment_note": null,
        "employee": {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        },
        "assigner": {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        },
        "team": {
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "team_name": "Full Stack"
        }
      }
    ],
    "task_dependencies": [],
    "issues": [],
    "task_attachments": [],
    "is_overdue": true,
    "completed_at": null,
    "overdue_days": 1,
    "latest_update": null,
    "days_since_last_update": 0,
    "expected_completion_date": "2026-12-22T00:00:00.000Z",
    "recent_updates": [],
    "participants": {
      "teams": [
        {
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "team_name": "Full Stack",
          "roles": [
            "owner"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "roles": [
            "reviewer"
          ]
        }
      ]
    },
    "permissions": {
      "can_edit": true,
      "can_assign": true,
      "can_close": true,
      "can_change_status": true,
      "can_reopen": false,
      "can_cancel": true,
      "can_verify": false,
      "can_claim": false,
      "can_transfer": true,
      "can_assign_others": false,
      "can_transfer_to_employee": false,
      "can_set_reviewer": true,
      "can_plan": true,
      "can_raise_dependency": true,
      "can_log_work": true,
      "can_comment": true,
      "can_attach": true,
      "can_escalate": true,
      "can_delete": false,
      "allowed_transitions": [
        {
          "status": "In_Progress",
          "label": "In Progress",
          "requires_reason": false
        },
        {
          "status": "On_Hold",
          "label": "On Hold",
          "requires_reason": false
        }
      ],
      "blocking_dependencies": 0
    }
  }
}
```

## POST /submissions

`POST /api/v1/submissions`

Request

```json
{
  "submission_date": "2026-12-22",
  "completed_work": "Export mapping finished",
  "plan_for_tomorrow": "Test with real invoices",
  "task_updates": [
    {
      "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
      "update_text": "Mapping of invoice header and lines",
      "hours_spent": 5,
      "progress_percentage": 40,
      "blockers": "VPN is slow",
      "next_action": "Test import"
    }
  ]
}
```

Response 201

```json
{
  "data": {
    "submission_id": "5037c030-21e5-42ac-9584-3f1fb4662e90",
    "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "submission_date": "2026-12-22T00:00:00.000Z",
    "completed_work": "Export mapping finished",
    "work_in_progress": null,
    "new_tasks": null,
    "blockers": null,
    "dependencies": null,
    "plan_for_tomorrow": "Test with real invoices",
    "submitted_at": "2026-12-23T07:59:33.939Z",
    "updated_at": "2026-12-23T07:59:33.939Z",
    "first_submitted_at": "2026-12-23T07:59:33.939Z",
    "employee": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
      "team": {
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "team_name": "Full Stack"
      }
    },
    "task_updates": [
      {
        "task_update_id": "fbb3552a-2d24-4c84-8998-17fde4a8555f",
        "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "update_text": "Mapping of invoice header and lines",
        "progress_percentage": 40,
        "hours_spent": 5,
        "update_source": "Manual",
        "created_at": "2026-12-23T07:59:33.945Z",
        "work_date": "2026-12-22T00:00:00.000Z",
        "entry_type": "WorkLog",
        "blockers": "VPN is slow",
        "next_action": "Test import",
        "submission_id": "5037c030-21e5-42ac-9584-3f1fb4662e90",
        "client_entry_id": null,
        "updated_at": null,
        "updated_by": null,
        "deleted_at": null,
        "deleted_by": null,
        "employee": {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        },
        "corrector": null,
        "task": {
          "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
          "task_number": "TSK-0000010",
          "task_title": "Coke invoice export",
          "status": "Assigned",
          "client": {
            "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
            "client_code": "COKE",
            "client_name": "Coke"
          },
          "project": {
            "project_id": "a0999e1c-34e0-403d-9e14-ea061e53cb24",
            "project_code": "COKE-ERP",
            "project_name": "Coke ERP"
          },
          "team": {
            "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
            "team_name": "Full Stack"
          }
        },
        "planning": {
          "estimated_hours": 16,
          "remaining_hours": null,
          "expected_completion_date": null,
          "next_action": "Test import",
          "updated_at": "2026-12-23T07:59:33.936Z"
        }
      }
    ],
    "day_entries": [
      {
        "task_update_id": "fbb3552a-2d24-4c84-8998-17fde4a8555f",
        "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "update_text": "Mapping of invoice header and lines",
        "progress_percentage": 40,
        "hours_spent": 5,
        "update_source": "Manual",
        "created_at": "2026-12-23T07:59:33.945Z",
        "work_date": "2026-12-22T00:00:00.000Z",
        "entry_type": "WorkLog",
        "blockers": "VPN is slow",
        "next_action": "Test import",
        "submission_id": "5037c030-21e5-42ac-9584-3f1fb4662e90",
        "client_entry_id": null,
        "updated_at": null,
        "updated_by": null,
        "deleted_at": null,
        "deleted_by": null,
        "employee": {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        },
        "corrector": null,
        "task": {
          "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
          "task_number": "TSK-0000010",
          "task_title": "Coke invoice export",
          "status": "In_Progress",
          "client": {
            "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
            "client_code": "COKE",
            "client_name": "Coke"
          },
          "project": {
            "project_id": "a0999e1c-34e0-403d-9e14-ea061e53cb24",
            "project_code": "COKE-ERP",
            "project_name": "Coke ERP"
          },
          "team": {
            "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
            "team_name": "Full Stack"
          }
        }
      }
    ],
    "total_hours": 5
  }
}
```

## POST /tasks/{id}/updates

`POST /api/v1/tasks/6e4981e8-4f41-4ac8-b960-a3884d55e4dc/updates`

Request

```json
{
  "update_text": "Tested with 20 invoices",
  "work_date": "2026-12-23",
  "hours_spent": 3,
  "progress_percentage": 60,
  "remaining_hours": 6,
  "next_action": "Handle credit notes",
  "client_entry_id": "6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21"
}
```

Response 201

```json
{
  "data": {
    "task_update_id": "3b376025-3d73-4b19-bf41-a58ace5de1b0",
    "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
    "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "update_text": "Tested with 20 invoices",
    "progress_percentage": 60,
    "hours_spent": 3,
    "update_source": "Manual",
    "created_at": "2026-12-23T07:59:33.971Z",
    "work_date": "2026-12-23T00:00:00.000Z",
    "entry_type": "WorkLog",
    "blockers": null,
    "next_action": "Handle credit notes",
    "submission_id": null,
    "client_entry_id": "6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21",
    "updated_at": null,
    "updated_by": null,
    "deleted_at": null,
    "deleted_by": null,
    "employee": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "corrector": null,
    "task": {
      "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
      "task_number": "TSK-0000010",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "client": {
        "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "project": {
        "project_id": "a0999e1c-34e0-403d-9e14-ea061e53cb24",
        "project_code": "COKE-ERP",
        "project_name": "Coke ERP"
      },
      "team": {
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "team_name": "Full Stack"
      }
    },
    "planning": {
      "estimated_hours": 16,
      "remaining_hours": 6,
      "expected_completion_date": null,
      "next_action": "Handle credit notes",
      "updated_at": "2026-12-23T07:59:33.966Z"
    }
  }
}
```

## PATCH /tasks/{id}/updates/{updateId}

`PATCH /api/v1/tasks/6e4981e8-4f41-4ac8-b960-a3884d55e4dc/updates/3b376025-3d73-4b19-bf41-a58ace5de1b0`

Request

```json
{
  "hours_spent": 2.5,
  "correction_reason": "Lunch counted by mistake"
}
```

Response 200

```json
{
  "data": {
    "task_update_id": "3b376025-3d73-4b19-bf41-a58ace5de1b0",
    "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
    "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "update_text": "Tested with 20 invoices",
    "progress_percentage": 60,
    "hours_spent": 2.5,
    "update_source": "Manual",
    "created_at": "2026-12-23T07:59:33.971Z",
    "work_date": "2026-12-23T00:00:00.000Z",
    "entry_type": "WorkLog",
    "blockers": null,
    "next_action": "Handle credit notes",
    "submission_id": null,
    "client_entry_id": "6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21",
    "updated_at": "2026-12-23T07:59:33.992Z",
    "updated_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "deleted_at": null,
    "deleted_by": null,
    "employee": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "corrector": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "task": {
      "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
      "task_number": "TSK-0000010",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "client": {
        "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "project": {
        "project_id": "a0999e1c-34e0-403d-9e14-ea061e53cb24",
        "project_code": "COKE-ERP",
        "project_name": "Coke ERP"
      },
      "team": {
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "team_name": "Full Stack"
      }
    }
  }
}
```

## GET /tasks/{id}/updates

`GET /api/v1/tasks/6e4981e8-4f41-4ac8-b960-a3884d55e4dc/updates`

Response 200

```json
{
  "data": [
    {
      "task_update_id": "3b376025-3d73-4b19-bf41-a58ace5de1b0",
      "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "update_text": "Tested with 20 invoices",
      "progress_percentage": 60,
      "hours_spent": 2.5,
      "update_source": "Manual",
      "created_at": "2026-12-23T07:59:33.971Z",
      "work_date": "2026-12-23T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": null,
      "next_action": "Handle credit notes",
      "submission_id": null,
      "client_entry_id": "6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21",
      "updated_at": "2026-12-23T07:59:33.992Z",
      "updated_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "corrector": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      }
    },
    {
      "task_update_id": "fbb3552a-2d24-4c84-8998-17fde4a8555f",
      "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "update_text": "Mapping of invoice header and lines",
      "progress_percentage": 40,
      "hours_spent": 5,
      "update_source": "Manual",
      "created_at": "2026-12-23T07:59:33.945Z",
      "work_date": "2026-12-22T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": "VPN is slow",
      "next_action": "Test import",
      "submission_id": "5037c030-21e5-42ac-9584-3f1fb4662e90",
      "client_entry_id": null,
      "updated_at": null,
      "updated_by": null,
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "corrector": null
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 2,
    "totalPages": 1
  }
}
```

## GET /tasks/{id}/updates/{updateId}/history

`GET /api/v1/tasks/6e4981e8-4f41-4ac8-b960-a3884d55e4dc/updates/3b376025-3d73-4b19-bf41-a58ace5de1b0/history`

Response 200

```json
{
  "data": {
    "entry": {
      "task_update_id": "3b376025-3d73-4b19-bf41-a58ace5de1b0",
      "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "update_text": "Tested with 20 invoices",
      "progress_percentage": 60,
      "hours_spent": 2.5,
      "update_source": "Manual",
      "created_at": "2026-12-23T07:59:33.971Z",
      "work_date": "2026-12-23T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": null,
      "next_action": "Handle credit notes",
      "submission_id": null,
      "client_entry_id": "6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21",
      "updated_at": "2026-12-23T07:59:33.992Z",
      "updated_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "corrector": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "task": {
        "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
        "task_number": "TSK-0000010",
        "task_title": "Coke invoice export",
        "status": "In_Progress",
        "client": {
          "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
          "client_code": "COKE",
          "client_name": "Coke"
        },
        "project": {
          "project_id": "a0999e1c-34e0-403d-9e14-ea061e53cb24",
          "project_code": "COKE-ERP",
          "project_name": "Coke ERP"
        },
        "team": {
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "team_name": "Full Stack"
        }
      }
    },
    "corrections": [
      {
        "audit_log_id": "0d1aa86e-af88-458b-9fa2-573fc38648ed",
        "action": "WORK_LOG_CORRECT",
        "old_values": {
          "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
          "hours_spent": 3
        },
        "new_values": {
          "reason": "Lunch counted by mistake",
          "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
          "hours_spent": 2.5
        },
        "occurred_at": "2026-12-23T07:59:33.995Z",
        "actor": {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        }
      }
    ]
  }
}
```

## GET /work-logs

`GET /api/v1/work-logs?from=2026-12-22&to=2026-12-23&team_id=c82e8391-aac4-4039-9756-dd6a055d1e11`

Response 200

```json
{
  "data": [
    {
      "task_update_id": "3b376025-3d73-4b19-bf41-a58ace5de1b0",
      "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "update_text": "Tested with 20 invoices",
      "progress_percentage": 60,
      "hours_spent": 2.5,
      "update_source": "Manual",
      "created_at": "2026-12-23T07:59:33.971Z",
      "work_date": "2026-12-23T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": null,
      "next_action": "Handle credit notes",
      "submission_id": null,
      "client_entry_id": "6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21",
      "updated_at": "2026-12-23T07:59:33.992Z",
      "updated_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "corrector": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "task": {
        "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
        "task_number": "TSK-0000010",
        "task_title": "Coke invoice export",
        "status": "In_Progress",
        "client": {
          "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
          "client_code": "COKE",
          "client_name": "Coke"
        },
        "project": {
          "project_id": "a0999e1c-34e0-403d-9e14-ea061e53cb24",
          "project_code": "COKE-ERP",
          "project_name": "Coke ERP"
        },
        "team": {
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "team_name": "Full Stack"
        }
      }
    },
    {
      "task_update_id": "fbb3552a-2d24-4c84-8998-17fde4a8555f",
      "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "update_text": "Mapping of invoice header and lines",
      "progress_percentage": 40,
      "hours_spent": 5,
      "update_source": "Manual",
      "created_at": "2026-12-23T07:59:33.945Z",
      "work_date": "2026-12-22T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": "VPN is slow",
      "next_action": "Test import",
      "submission_id": "5037c030-21e5-42ac-9584-3f1fb4662e90",
      "client_entry_id": null,
      "updated_at": null,
      "updated_by": null,
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "corrector": null,
      "task": {
        "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
        "task_number": "TSK-0000010",
        "task_title": "Coke invoice export",
        "status": "In_Progress",
        "client": {
          "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
          "client_code": "COKE",
          "client_name": "Coke"
        },
        "project": {
          "project_id": "a0999e1c-34e0-403d-9e14-ea061e53cb24",
          "project_code": "COKE-ERP",
          "project_name": "Coke ERP"
        },
        "team": {
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "team_name": "Full Stack"
        }
      }
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 2,
    "totalPages": 1,
    "total_hours": 7.5
  }
}
```

## GET /work-logs/summary

`GET /api/v1/work-logs/summary?from=2026-12-22&to=2026-12-23&group_by=employee`

Response 200

```json
{
  "data": {
    "from": "2026-12-22",
    "to": "2026-12-23",
    "group_by": "employee",
    "total_hours": 7.5,
    "rows": [
      {
        "key": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "label": "John",
        "hours": 7.5,
        "entries": 2,
        "entries_without_hours": 0,
        "tasks": 1,
        "employees": 1,
        "days": 2
      }
    ]
  },
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

## POST /tasks/{id}/dependencies

`POST /api/v1/tasks/6e4981e8-4f41-4ac8-b960-a3884d55e4dc/dependencies`

Request

```json
{
  "dependency_team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
  "dependency_description": "Enable the invoice endpoint in X3",
  "reason": "Only the X3 team has access",
  "due_date": "2026-12-26"
}
```

Response 201

```json
{
  "data": {
    "dependency_id": "8e0790f7-2cae-4207-8e2f-4523b7a5a464",
    "main_task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
    "dependency_team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
    "allocated_employee_id": null,
    "dependency_description": "Enable the invoice endpoint in X3",
    "status": "Assigned",
    "assigned_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "assigned_at": "2026-12-23T07:59:34.057Z",
    "due_date": "2026-12-26T00:00:00.000Z",
    "completed_at": null,
    "created_at": "2026-12-23T07:59:34.057Z",
    "updated_at": "2026-12-23T07:59:34.057Z",
    "reason": "Only the X3 team has access",
    "acknowledged_at": null,
    "acknowledged_by": null,
    "main_task": {
      "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
      "task_number": "TSK-0000010",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "priority": "High",
      "due_date": "2026-12-22T00:00:00.000Z",
      "created_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "assigned_to": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "client": {
        "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "team": {
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "team_name": "Full Stack"
      }
    },
    "allocated_employee": null,
    "assigner": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "acknowledger": null,
    "dependency_team": {
      "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
      "team_name": "X3",
      "team_lead_employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc"
    },
    "is_overdue": false,
    "awaiting_allocation": true,
    "requires_lead_acceptance": false
  }
}
```

## POST /dependencies/{id}/status

`POST /api/v1/dependencies/8e0790f7-2cae-4207-8e2f-4523b7a5a464/status`

Request

```json
{
  "status": "Acknowledged"
}
```

Response 200

```json
{
  "data": {
    "dependency_id": "8e0790f7-2cae-4207-8e2f-4523b7a5a464",
    "main_task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
    "dependency_team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
    "allocated_employee_id": null,
    "dependency_description": "Enable the invoice endpoint in X3",
    "status": "Acknowledged",
    "assigned_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "assigned_at": "2026-12-23T07:59:34.057Z",
    "due_date": "2026-12-26T00:00:00.000Z",
    "completed_at": null,
    "created_at": "2026-12-23T07:59:34.057Z",
    "updated_at": "2026-12-23T07:59:34.081Z",
    "reason": "Only the X3 team has access",
    "acknowledged_at": "2026-12-23T07:59:34.081Z",
    "acknowledged_by": "723b30f0-d258-4db5-982f-e9b397f6eecc",
    "main_task": {
      "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
      "task_number": "TSK-0000010",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "priority": "High",
      "due_date": "2026-12-22T00:00:00.000Z",
      "created_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "assigned_to": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "client": {
        "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "team": {
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "team_name": "Full Stack"
      }
    },
    "allocated_employee": null,
    "assigner": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "acknowledger": {
      "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
      "employee_name": "X3 Lead",
      "employee_code": "T0006",
      "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
    },
    "dependency_team": {
      "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
      "team_name": "X3",
      "team_lead_employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc"
    },
    "is_overdue": false,
    "awaiting_allocation": true
  }
}
```

## POST /dependencies/{id}/accept

`POST /api/v1/dependencies/8e0790f7-2cae-4207-8e2f-4523b7a5a464/accept`

Request

```json
{
  "allocated_employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed"
}
```

Response 200

```json
{
  "data": {
    "dependency_id": "8e0790f7-2cae-4207-8e2f-4523b7a5a464",
    "main_task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
    "dependency_team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
    "allocated_employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
    "dependency_description": "Enable the invoice endpoint in X3",
    "status": "Acknowledged",
    "assigned_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "assigned_at": "2026-12-23T07:59:34.057Z",
    "due_date": "2026-12-26T00:00:00.000Z",
    "completed_at": null,
    "created_at": "2026-12-23T07:59:34.057Z",
    "updated_at": "2026-12-23T07:59:34.101Z",
    "reason": "Only the X3 team has access",
    "acknowledged_at": "2026-12-23T07:59:34.081Z",
    "acknowledged_by": "723b30f0-d258-4db5-982f-e9b397f6eecc",
    "main_task": {
      "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
      "task_number": "TSK-0000010",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "priority": "High",
      "due_date": "2026-12-22T00:00:00.000Z",
      "created_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "assigned_to": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "client": {
        "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "team": {
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "team_name": "Full Stack"
      }
    },
    "allocated_employee": {
      "employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
      "employee_name": "Paul",
      "employee_code": "T0008",
      "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
    },
    "assigner": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "acknowledger": {
      "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
      "employee_name": "X3 Lead",
      "employee_code": "T0006",
      "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
    },
    "dependency_team": {
      "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
      "team_name": "X3",
      "team_lead_employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc"
    },
    "is_overdue": false,
    "awaiting_allocation": false
  }
}
```

## GET /dependencies

`GET /api/v1/dependencies?scope=team&open=true`

Response 200

```json
{
  "data": [
    {
      "dependency_id": "8e0790f7-2cae-4207-8e2f-4523b7a5a464",
      "main_task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
      "dependency_team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
      "allocated_employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
      "dependency_description": "Enable the invoice endpoint in X3",
      "status": "Acknowledged",
      "assigned_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "assigned_at": "2026-12-23T07:59:34.057Z",
      "due_date": "2026-12-26T00:00:00.000Z",
      "completed_at": null,
      "created_at": "2026-12-23T07:59:34.057Z",
      "updated_at": "2026-12-23T07:59:34.101Z",
      "reason": "Only the X3 team has access",
      "acknowledged_at": "2026-12-23T07:59:34.081Z",
      "acknowledged_by": "723b30f0-d258-4db5-982f-e9b397f6eecc",
      "main_task": {
        "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
        "task_number": "TSK-0000010",
        "task_title": "Coke invoice export",
        "status": "In_Progress",
        "priority": "High",
        "due_date": "2026-12-22T00:00:00.000Z",
        "created_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "assigned_to": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "client": {
          "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
          "client_code": "COKE",
          "client_name": "Coke"
        },
        "team": {
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "team_name": "Full Stack"
        }
      },
      "allocated_employee": {
        "employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
        "employee_name": "Paul",
        "employee_code": "T0008",
        "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
      },
      "assigner": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "acknowledger": {
        "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
      },
      "dependency_team": {
        "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
        "team_name": "X3",
        "team_lead_employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc"
      },
      "is_overdue": false,
      "awaiting_allocation": false
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

## POST /tasks/{id}/comments

`POST /api/v1/tasks/6e4981e8-4f41-4ac8-b960-a3884d55e4dc/comments`

Request

```json
{
  "comment_text": "Can you check the VAT rounding?",
  "mentions": [
    "03e0ac28-c467-45c5-be21-3e5f7b887ac5"
  ]
}
```

Response 201

```json
{
  "data": {
    "comment_id": "d3976a50-14e3-45e7-861c-efdcf8ff6a7c",
    "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
    "parent_comment_id": null,
    "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "comment_text": "Can you check the VAT rounding?",
    "created_at": "2026-12-23T07:59:34.130Z",
    "edited_at": null,
    "deleted_at": null,
    "author": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "is_deleted": false,
    "is_edited": false,
    "mentions": [
      {
        "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      }
    ],
    "permissions": {
      "can_edit": true,
      "can_delete": true
    }
  }
}
```

## GET /tasks/{id}/comments

`GET /api/v1/tasks/6e4981e8-4f41-4ac8-b960-a3884d55e4dc/comments`

Response 200

```json
{
  "data": [
    {
      "comment_id": "d3976a50-14e3-45e7-861c-efdcf8ff6a7c",
      "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
      "parent_comment_id": null,
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "comment_text": "Can you check the VAT rounding?",
      "created_at": "2026-12-23T07:59:34.130Z",
      "edited_at": null,
      "deleted_at": null,
      "author": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "is_deleted": false,
      "is_edited": false,
      "mentions": [
        {
          "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        }
      ],
      "permissions": {
        "can_edit": true,
        "can_delete": true
      },
      "replies": [
        {
          "comment_id": "67af0168-701c-4f16-ad73-c4e3d5205db7",
          "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
          "parent_comment_id": "d3976a50-14e3-45e7-861c-efdcf8ff6a7c",
          "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
          "comment_text": "Looks right to me",
          "created_at": "2026-12-23T07:59:34.142Z",
          "edited_at": null,
          "deleted_at": null,
          "author": {
            "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
            "employee_name": "FS Lead",
            "employee_code": "T0005",
            "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
          },
          "is_deleted": false,
          "is_edited": false,
          "mentions": [],
          "permissions": {
            "can_edit": false,
            "can_delete": false
          }
        }
      ]
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

## GET /tasks/{id}/mentionable

`GET /api/v1/tasks/6e4981e8-4f41-4ac8-b960-a3884d55e4dc/mentionable?q=lead`

Response 200

```json
{
  "data": [
    {
      "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
      "employee_name": "FS Lead",
      "employee_code": "T0005",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
      "team": {
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "team_name": "Full Stack"
      }
    },
    {
      "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
      "employee_name": "X3 Lead",
      "employee_code": "T0006",
      "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
      "team": {
        "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
        "team_name": "X3"
      }
    }
  ]
}
```

## GET /queues

`GET /api/v1/queues`

Response 200

```json
{
  "data": [
    {
      "key": "my_assigned",
      "label": "Assigned to me",
      "count": 1,
      "url": "/tasks?view=assigned&bucket=open"
    },
    {
      "key": "my_created",
      "label": "Created by me",
      "count": 1,
      "url": "/tasks?view=created&bucket=open"
    },
    {
      "key": "team_open",
      "label": "Open in my team",
      "count": 2,
      "url": "/tasks?view=team_open"
    },
    {
      "key": "team_unassigned",
      "label": "Unassigned in my team",
      "count": 1,
      "url": "/tasks?view=team_unassigned"
    },
    {
      "key": "claimable",
      "label": "Available to claim",
      "count": 1,
      "url": "/tasks?view=claimable"
    },
    {
      "key": "awaiting_my_verification",
      "label": "Waiting for my verification",
      "count": 0,
      "url": "/tasks?view=verification"
    },
    {
      "key": "my_overdue",
      "label": "My overdue tasks",
      "count": 1,
      "url": "/tasks?view=assigned&bucket=overdue"
    },
    {
      "key": "my_blocked",
      "label": "My blocked tasks",
      "count": 0,
      "url": "/tasks?view=assigned&bucket=blocked"
    },
    {
      "key": "incoming_dependencies",
      "label": "Dependencies for me",
      "count": 0,
      "url": "/dependencies?scope=assigned&open=true"
    },
    {
      "key": "my_requested_dependencies",
      "label": "Dependencies I raised",
      "count": 1,
      "url": "/dependencies?scope=requested&open=true"
    }
  ]
}
```

## POST /tasks/{id}/claim

`POST /api/v1/tasks/af36c952-00c1-4e38-ac4b-7078032563ff/claim`

Response 200

```json
{
  "data": {
    "task_id": "af36c952-00c1-4e38-ac4b-7078032563ff",
    "task_number": "TSK-0000011",
    "client_id": null,
    "project_id": null,
    "task_title": "Update the user guide",
    "task_description": null,
    "task_category": "Other",
    "created_by": "e845820f-d732-4019-ba0e-a4e77c0fd35d",
    "assigned_to": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "assigned_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
    "task_date": "2026-12-23T00:00:00.000Z",
    "due_date": null,
    "priority": "Medium",
    "status": "Assigned",
    "percentage_completed": 0,
    "is_blocked": false,
    "blocker_reason": null,
    "dependency_available": true,
    "source": "Manual",
    "actual_completion_date": null,
    "tested_by": null,
    "tested_at": null,
    "closed_by": null,
    "closed_at": null,
    "legacy_visible": null,
    "legacy_constant": null,
    "legacy_reason": null,
    "created_at": "2026-12-23T07:59:33.915Z",
    "updated_at": "2026-12-23T07:59:34.221Z",
    "deleted_at": null,
    "reviewer_id": null,
    "planning": null,
    "client": null,
    "project": null,
    "team": {
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
      "team_name": "Full Stack"
    },
    "creator": {
      "employee_id": "e845820f-d732-4019-ba0e-a4e77c0fd35d",
      "employee_name": "Manager",
      "employee_code": "T0003",
      "team_id": null
    },
    "assignee": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "reviewer": null,
    "_count": {
      "task_dependencies": 0,
      "issues": 0,
      "task_attachments": 0,
      "task_updates": 0,
      "task_comments": 0
    },
    "assigner": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "1d7eb0b7-17dd-46e2-b45a-9dd3edba20a4",
        "task_id": "af36c952-00c1-4e38-ac4b-7078032563ff",
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "assigned_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "assigned_at": "2026-12-23T07:59:34.226Z",
        "unassigned_at": null,
        "assignment_note": "Claimed from the team queue",
        "employee": {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        },
        "assigner": {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        },
        "team": {
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "team_name": "Full Stack"
        }
      }
    ],
    "task_dependencies": [],
    "issues": [],
    "task_attachments": [],
    "is_overdue": false,
    "completed_at": null,
    "overdue_days": 0,
    "latest_update": null,
    "days_since_last_update": 0,
    "expected_completion_date": null,
    "recent_updates": [],
    "participants": {
      "teams": [
        {
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "team_name": "Full Stack",
          "roles": [
            "owner"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "e845820f-d732-4019-ba0e-a4e77c0fd35d",
          "employee_name": "Manager",
          "employee_code": "T0003",
          "team_id": null,
          "roles": [
            "creator"
          ]
        }
      ]
    },
    "permissions": {
      "can_edit": true,
      "can_assign": false,
      "can_close": false,
      "can_change_status": true,
      "can_reopen": false,
      "can_cancel": false,
      "can_verify": false,
      "can_claim": false,
      "can_transfer": true,
      "can_assign_others": false,
      "can_transfer_to_employee": false,
      "can_set_reviewer": false,
      "can_plan": true,
      "can_raise_dependency": true,
      "can_log_work": true,
      "can_comment": true,
      "can_attach": true,
      "can_escalate": true,
      "can_delete": false,
      "allowed_transitions": [
        {
          "status": "In_Progress",
          "label": "In Progress",
          "requires_reason": false
        },
        {
          "status": "On_Hold",
          "label": "On Hold",
          "requires_reason": false
        }
      ],
      "blocking_dependencies": 0
    }
  }
}
```

## POST /tasks/{id}/transfer

`POST /api/v1/tasks/af36c952-00c1-4e38-ac4b-7078032563ff/transfer`

Request

```json
{
  "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
  "reason": "The guide is about X3 screens",
  "assigned_to": "91eb5587-48ed-4d1c-b396-21e811dae2ed"
}
```

Response 200

```json
{
  "data": {
    "task_id": "af36c952-00c1-4e38-ac4b-7078032563ff",
    "task_number": "TSK-0000011",
    "client_id": null,
    "project_id": null,
    "task_title": "Update the user guide",
    "task_description": null,
    "task_category": "Other",
    "created_by": "e845820f-d732-4019-ba0e-a4e77c0fd35d",
    "assigned_to": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
    "assigned_by": "e845820f-d732-4019-ba0e-a4e77c0fd35d",
    "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
    "task_date": "2026-12-23T00:00:00.000Z",
    "due_date": null,
    "priority": "Medium",
    "status": "Assigned",
    "percentage_completed": 0,
    "is_blocked": false,
    "blocker_reason": null,
    "dependency_available": true,
    "source": "Manual",
    "actual_completion_date": null,
    "tested_by": null,
    "tested_at": null,
    "closed_by": null,
    "closed_at": null,
    "legacy_visible": null,
    "legacy_constant": null,
    "legacy_reason": null,
    "created_at": "2026-12-23T07:59:33.915Z",
    "updated_at": "2026-12-23T07:59:34.251Z",
    "deleted_at": null,
    "reviewer_id": null,
    "planning": null,
    "client": null,
    "project": null,
    "team": {
      "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
      "team_name": "X3"
    },
    "creator": {
      "employee_id": "e845820f-d732-4019-ba0e-a4e77c0fd35d",
      "employee_name": "Manager",
      "employee_code": "T0003",
      "team_id": null
    },
    "assignee": {
      "employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
      "employee_name": "Paul",
      "employee_code": "T0008",
      "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
    },
    "reviewer": null,
    "_count": {
      "task_dependencies": 0,
      "issues": 0,
      "task_attachments": 0,
      "task_updates": 0,
      "task_comments": 0
    },
    "assigner": {
      "employee_id": "e845820f-d732-4019-ba0e-a4e77c0fd35d",
      "employee_name": "Manager",
      "employee_code": "T0003",
      "team_id": null
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "0c9f32fd-29c2-4091-9693-69f16ba5be21",
        "task_id": "af36c952-00c1-4e38-ac4b-7078032563ff",
        "employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
        "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
        "assigned_by": "e845820f-d732-4019-ba0e-a4e77c0fd35d",
        "assigned_at": "2026-12-23T07:59:34.257Z",
        "unassigned_at": null,
        "assignment_note": "Transfer: The guide is about X3 screens",
        "employee": {
          "employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
        },
        "assigner": {
          "employee_id": "e845820f-d732-4019-ba0e-a4e77c0fd35d",
          "employee_name": "Manager",
          "employee_code": "T0003",
          "team_id": null
        },
        "team": {
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
          "team_name": "X3"
        }
      }
    ],
    "task_dependencies": [],
    "issues": [],
    "task_attachments": [],
    "is_overdue": false,
    "completed_at": null,
    "overdue_days": 0,
    "latest_update": null,
    "days_since_last_update": 0,
    "expected_completion_date": null,
    "recent_updates": [],
    "participants": {
      "teams": [
        {
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
          "team_name": "X3",
          "roles": [
            "owner"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "e845820f-d732-4019-ba0e-a4e77c0fd35d",
          "employee_name": "Manager",
          "employee_code": "T0003",
          "team_id": null,
          "roles": [
            "creator"
          ]
        }
      ]
    },
    "permissions": {
      "can_edit": true,
      "can_assign": true,
      "can_close": true,
      "can_change_status": true,
      "can_reopen": false,
      "can_cancel": true,
      "can_verify": false,
      "can_claim": false,
      "can_transfer": true,
      "can_assign_others": true,
      "can_transfer_to_employee": true,
      "can_set_reviewer": true,
      "can_plan": true,
      "can_raise_dependency": true,
      "can_log_work": true,
      "can_comment": true,
      "can_attach": true,
      "can_escalate": true,
      "can_delete": true,
      "allowed_transitions": [
        {
          "status": "In_Progress",
          "label": "In Progress",
          "requires_reason": false
        },
        {
          "status": "On_Hold",
          "label": "On Hold",
          "requires_reason": false
        }
      ],
      "blocking_dependencies": 0
    }
  }
}
```

## GET /tasks/{id}/transfers

`GET /api/v1/tasks/af36c952-00c1-4e38-ac4b-7078032563ff/transfers`

Response 200

```json
{
  "data": [
    {
      "transfer_id": "6546b3d9-c7e6-4cbf-9ad4-2375349bb1c6",
      "task_id": "af36c952-00c1-4e38-ac4b-7078032563ff",
      "from_team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
      "to_team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
      "from_employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "to_employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
      "reason": "The guide is about X3 screens",
      "transferred_by": "e845820f-d732-4019-ba0e-a4e77c0fd35d",
      "transferred_at": "2026-12-23T07:59:34.259Z",
      "from_team": {
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "team_name": "Full Stack"
      },
      "to_team": {
        "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
        "team_name": "X3"
      },
      "from_employee": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "to_employee": {
        "employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
        "employee_name": "Paul",
        "employee_code": "T0008",
        "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
      },
      "transferrer": {
        "employee_id": "e845820f-d732-4019-ba0e-a4e77c0fd35d",
        "employee_name": "Manager",
        "employee_code": "T0003",
        "team_id": null
      }
    }
  ]
}
```

## POST /reminders

`POST /api/v1/reminders`

Request

```json
{
  "type": "daily_update",
  "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
  "message": "Please close your day before 19:00"
}
```

Response 200

```json
{
  "data": {
    "type": "daily_update",
    "dry_run": false,
    "sent_count": 2,
    "skipped_count": 0,
    "sent": [
      {
        "employee": {
          "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        },
        "title": "Reminder: daily update for 2026-12-23",
        "message": "Please close your day before 19:00\n\nYour daily update has not been submitted yet."
      },
      {
        "employee": {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        },
        "title": "Reminder: daily update for 2026-12-23",
        "message": "Please close your day before 19:00\n\nYou have logged work but not submitted your day yet."
      }
    ],
    "skipped": []
  }
}
```

## GET /reminders

`GET /api/v1/reminders`

Response 200

```json
{
  "data": [
    {
      "reminder_id": "1864ba8f-e723-4141-83cb-6c47d2b4804d",
      "reminder_type": "daily_update",
      "recipient_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
      "entity_type": "daily_submission",
      "entity_id": null,
      "reminder_date": "2026-12-23T00:00:00.000Z",
      "message": "Please close your day before 19:00\n\nYour daily update has not been submitted yet.",
      "sent_by": "688c6f5d-3fc9-46cc-8820-ea6fc1e4dd08",
      "sent_at": "2026-12-23T07:59:34.314Z",
      "recipient": {
        "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "sender": {
        "employee_id": "688c6f5d-3fc9-46cc-8820-ea6fc1e4dd08",
        "employee_name": "Sam",
        "employee_code": null,
        "team_id": null
      }
    },
    {
      "reminder_id": "3a75323b-d4f5-4b1c-8990-ba229102ee2c",
      "reminder_type": "daily_update",
      "recipient_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "entity_type": "daily_submission",
      "entity_id": null,
      "reminder_date": "2026-12-23T00:00:00.000Z",
      "message": "Please close your day before 19:00\n\nYou have logged work but not submitted your day yet.",
      "sent_by": "688c6f5d-3fc9-46cc-8820-ea6fc1e4dd08",
      "sent_at": "2026-12-23T07:59:34.314Z",
      "recipient": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "sender": {
        "employee_id": "688c6f5d-3fc9-46cc-8820-ea6fc1e4dd08",
        "employee_name": "Sam",
        "employee_code": null,
        "team_id": null
      }
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 2,
    "totalPages": 1
  }
}
```

## POST /tasks/{id}/escalate

`POST /api/v1/tasks/6e4981e8-4f41-4ac8-b960-a3884d55e4dc/escalate`

Request

```json
{
  "reason": "The client is waiting for this export"
}
```

Response 200

```json
{
  "data": {
    "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
    "task_number": "TSK-0000010",
    "notified": [
      {
        "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      }
    ]
  }
}
```

## POST /calendar

`POST /api/v1/calendar`

Request

```json
{
  "entry_type": "Leave",
  "employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
  "date_from": "2026-12-28",
  "date_to": "2026-12-30",
  "title": "Annual leave"
}
```

Response 201

```json
{
  "data": {
    "calendar_id": "628bd5f1-5d3c-44e2-9e8a-d10ef3008d69",
    "entry_type": "Leave",
    "employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
    "date_from": "2026-12-28T00:00:00.000Z",
    "date_to": "2026-12-30T00:00:00.000Z",
    "title": "Annual leave",
    "created_by": "723b30f0-d258-4db5-982f-e9b397f6eecc",
    "created_at": "2026-12-23T07:59:34.350Z",
    "employee": {
      "employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
      "employee_name": "Paul",
      "employee_code": "T0008",
      "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
    },
    "creator": {
      "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
      "employee_name": "X3 Lead",
      "employee_code": "T0006",
      "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
    }
  }
}
```

## GET /calendar

`GET /api/v1/calendar?from=2026-12-23`

Response 200

```json
{
  "data": [
    {
      "calendar_id": "628bd5f1-5d3c-44e2-9e8a-d10ef3008d69",
      "entry_type": "Leave",
      "employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
      "date_from": "2026-12-28T00:00:00.000Z",
      "date_to": "2026-12-30T00:00:00.000Z",
      "title": "Annual leave",
      "created_by": "723b30f0-d258-4db5-982f-e9b397f6eecc",
      "created_at": "2026-12-23T07:59:34.350Z",
      "employee": {
        "employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
        "employee_name": "Paul",
        "employee_code": "T0008",
        "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
      },
      "creator": {
        "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
      }
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 1,
    "totalPages": 1,
    "from": "2026-12-23",
    "to": "2027-03-23",
    "weekly_off_days": []
  }
}
```

## POST /tasks/{id}/status

`POST /api/v1/tasks/6e4981e8-4f41-4ac8-b960-a3884d55e4dc/status`

Request

```json
{
  "status": "Ready_for_Testing",
  "note": "Please verify with the June invoices"
}
```

Response 200

```json
{
  "data": {
    "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
    "task_number": "TSK-0000010",
    "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
    "project_id": "a0999e1c-34e0-403d-9e14-ea061e53cb24",
    "task_title": "Coke invoice export",
    "task_description": "Invoices from X3 must reach the portal",
    "task_category": "Other",
    "created_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "assigned_to": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "assigned_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
    "task_date": "2026-12-17T00:00:00.000Z",
    "due_date": "2026-12-22T00:00:00.000Z",
    "priority": "High",
    "status": "Ready_for_Testing",
    "percentage_completed": 60,
    "is_blocked": false,
    "blocker_reason": null,
    "dependency_available": true,
    "source": "Manual",
    "actual_completion_date": null,
    "tested_by": null,
    "tested_at": null,
    "closed_by": null,
    "closed_at": null,
    "legacy_visible": null,
    "legacy_constant": null,
    "legacy_reason": null,
    "created_at": "2026-12-23T07:59:33.881Z",
    "updated_at": "2026-12-23T07:59:34.365Z",
    "deleted_at": null,
    "reviewer_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
    "planning": {
      "estimated_hours": 16,
      "remaining_hours": 6,
      "expected_completion_date": null,
      "next_action": "Handle credit notes",
      "updated_at": "2026-12-23T07:59:33.966Z"
    },
    "client": {
      "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
      "client_code": "COKE",
      "client_name": "Coke"
    },
    "project": {
      "project_id": "a0999e1c-34e0-403d-9e14-ea061e53cb24",
      "project_code": "COKE-ERP",
      "project_name": "Coke ERP"
    },
    "team": {
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
      "team_name": "Full Stack"
    },
    "creator": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "assignee": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "reviewer": {
      "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
      "employee_name": "FS Lead",
      "employee_code": "T0005",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "_count": {
      "task_dependencies": 1,
      "issues": 0,
      "task_attachments": 0,
      "task_updates": 5,
      "task_comments": 2
    },
    "assigner": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "9aee6cf7-9bcf-4141-ae68-e36bfdaecd1c",
        "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "assigned_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "assigned_at": "2026-12-23T07:59:33.883Z",
        "unassigned_at": null,
        "assignment_note": null,
        "employee": {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        },
        "assigner": {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        },
        "team": {
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "team_name": "Full Stack"
        }
      }
    ],
    "task_dependencies": [
      {
        "dependency_id": "8e0790f7-2cae-4207-8e2f-4523b7a5a464",
        "main_task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
        "dependency_team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
        "allocated_employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
        "dependency_description": "Enable the invoice endpoint in X3",
        "status": "Acknowledged",
        "assigned_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "assigned_at": "2026-12-23T07:59:34.057Z",
        "due_date": "2026-12-26T00:00:00.000Z",
        "completed_at": null,
        "created_at": "2026-12-23T07:59:34.057Z",
        "updated_at": "2026-12-23T07:59:34.101Z",
        "reason": "Only the X3 team has access",
        "acknowledged_at": "2026-12-23T07:59:34.081Z",
        "acknowledged_by": "723b30f0-d258-4db5-982f-e9b397f6eecc",
        "allocated_employee": {
          "employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
        },
        "assigner": {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        },
        "dependency_team": {
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
          "team_name": "X3",
          "team_lead_employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc"
        }
      }
    ],
    "issues": [],
    "task_attachments": [],
    "is_overdue": true,
    "completed_at": null,
    "overdue_days": 1,
    "latest_update": {
      "task_update_id": "3e7fada7-af47-462e-b5d7-9b81201c1eb0",
      "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
      "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
      "update_text": "Dependency on X3 allocated to Paul",
      "progress_percentage": null,
      "hours_spent": null,
      "update_source": "Manual",
      "created_at": "2026-12-23T07:59:34.109Z",
      "work_date": "2026-12-23T00:00:00.000Z",
      "entry_type": "System",
      "blockers": null,
      "next_action": null,
      "submission_id": null,
      "client_entry_id": null,
      "updated_at": null,
      "updated_by": null,
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
      }
    },
    "days_since_last_update": 0,
    "expected_completion_date": "2026-12-22T00:00:00.000Z",
    "recent_updates": [
      {
        "task_update_id": "3e7fada7-af47-462e-b5d7-9b81201c1eb0",
        "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
        "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
        "update_text": "Dependency on X3 allocated to Paul",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "created_at": "2026-12-23T07:59:34.109Z",
        "work_date": "2026-12-23T00:00:00.000Z",
        "entry_type": "System",
        "blockers": null,
        "next_action": null,
        "submission_id": null,
        "client_entry_id": null,
        "updated_at": null,
        "updated_by": null,
        "deleted_at": null,
        "deleted_by": null,
        "employee": {
          "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
        }
      },
      {
        "task_update_id": "e8f6a442-cbfe-435a-8a5c-6481809db908",
        "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
        "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
        "update_text": "Dependency on X3: Assigned → Acknowledged",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "created_at": "2026-12-23T07:59:34.087Z",
        "work_date": "2026-12-23T00:00:00.000Z",
        "entry_type": "System",
        "blockers": null,
        "next_action": null,
        "submission_id": null,
        "client_entry_id": null,
        "updated_at": null,
        "updated_by": null,
        "deleted_at": null,
        "deleted_by": null,
        "employee": {
          "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
        }
      }
    ],
    "participants": {
      "teams": [
        {
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "team_name": "Full Stack",
          "roles": [
            "owner"
          ]
        },
        {
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
          "team_name": "X3",
          "roles": [
            "dependency"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "roles": [
            "reviewer"
          ]
        }
      ]
    },
    "permissions": {
      "can_edit": true,
      "can_assign": true,
      "can_close": true,
      "can_change_status": true,
      "can_reopen": false,
      "can_cancel": true,
      "can_verify": true,
      "can_claim": false,
      "can_transfer": true,
      "can_assign_others": false,
      "can_transfer_to_employee": false,
      "can_set_reviewer": true,
      "can_plan": true,
      "can_raise_dependency": true,
      "can_log_work": true,
      "can_comment": true,
      "can_attach": true,
      "can_escalate": true,
      "can_delete": false,
      "allowed_transitions": [
        {
          "status": "Testing",
          "label": "Testing",
          "requires_reason": false
        },
        {
          "status": "In_Progress",
          "label": "In Progress",
          "requires_reason": false
        }
      ],
      "blocking_dependencies": 1
    }
  }
}
```

## GET /tasks/{id}

`GET /api/v1/tasks/6e4981e8-4f41-4ac8-b960-a3884d55e4dc`

Response 200

```json
{
  "data": {
    "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
    "task_number": "TSK-0000010",
    "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
    "project_id": "a0999e1c-34e0-403d-9e14-ea061e53cb24",
    "task_title": "Coke invoice export",
    "task_description": "Invoices from X3 must reach the portal",
    "task_category": "Other",
    "created_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "assigned_to": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "assigned_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
    "task_date": "2026-12-17T00:00:00.000Z",
    "due_date": "2026-12-22T00:00:00.000Z",
    "priority": "High",
    "status": "Ready_for_Testing",
    "percentage_completed": 60,
    "is_blocked": false,
    "blocker_reason": null,
    "dependency_available": true,
    "source": "Manual",
    "actual_completion_date": null,
    "tested_by": null,
    "tested_at": null,
    "closed_by": null,
    "closed_at": null,
    "legacy_visible": null,
    "legacy_constant": null,
    "legacy_reason": null,
    "created_at": "2026-12-23T07:59:33.881Z",
    "updated_at": "2026-12-23T07:59:34.365Z",
    "deleted_at": null,
    "reviewer_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
    "planning": {
      "estimated_hours": 16,
      "remaining_hours": 6,
      "expected_completion_date": null,
      "next_action": "Handle credit notes",
      "updated_at": "2026-12-23T07:59:33.966Z"
    },
    "client": {
      "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
      "client_code": "COKE",
      "client_name": "Coke"
    },
    "project": {
      "project_id": "a0999e1c-34e0-403d-9e14-ea061e53cb24",
      "project_code": "COKE-ERP",
      "project_name": "Coke ERP"
    },
    "team": {
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
      "team_name": "Full Stack"
    },
    "creator": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "assignee": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "reviewer": {
      "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
      "employee_name": "FS Lead",
      "employee_code": "T0005",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "_count": {
      "task_dependencies": 1,
      "issues": 0,
      "task_attachments": 0,
      "task_updates": 5,
      "task_comments": 2
    },
    "assigner": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "9aee6cf7-9bcf-4141-ae68-e36bfdaecd1c",
        "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "assigned_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "assigned_at": "2026-12-23T07:59:33.883Z",
        "unassigned_at": null,
        "assignment_note": null,
        "employee": {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        },
        "assigner": {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        },
        "team": {
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "team_name": "Full Stack"
        }
      }
    ],
    "task_dependencies": [
      {
        "dependency_id": "8e0790f7-2cae-4207-8e2f-4523b7a5a464",
        "main_task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
        "dependency_team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
        "allocated_employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
        "dependency_description": "Enable the invoice endpoint in X3",
        "status": "Acknowledged",
        "assigned_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "assigned_at": "2026-12-23T07:59:34.057Z",
        "due_date": "2026-12-26T00:00:00.000Z",
        "completed_at": null,
        "created_at": "2026-12-23T07:59:34.057Z",
        "updated_at": "2026-12-23T07:59:34.101Z",
        "reason": "Only the X3 team has access",
        "acknowledged_at": "2026-12-23T07:59:34.081Z",
        "acknowledged_by": "723b30f0-d258-4db5-982f-e9b397f6eecc",
        "allocated_employee": {
          "employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
        },
        "assigner": {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        },
        "dependency_team": {
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
          "team_name": "X3",
          "team_lead_employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc"
        }
      }
    ],
    "issues": [],
    "task_attachments": [],
    "is_overdue": true,
    "completed_at": null,
    "overdue_days": 1,
    "latest_update": {
      "task_update_id": "3e7fada7-af47-462e-b5d7-9b81201c1eb0",
      "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
      "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
      "update_text": "Dependency on X3 allocated to Paul",
      "progress_percentage": null,
      "hours_spent": null,
      "update_source": "Manual",
      "created_at": "2026-12-23T07:59:34.109Z",
      "work_date": "2026-12-23T00:00:00.000Z",
      "entry_type": "System",
      "blockers": null,
      "next_action": null,
      "submission_id": null,
      "client_entry_id": null,
      "updated_at": null,
      "updated_by": null,
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
      }
    },
    "days_since_last_update": 0,
    "expected_completion_date": "2026-12-22T00:00:00.000Z",
    "recent_updates": [
      {
        "task_update_id": "3e7fada7-af47-462e-b5d7-9b81201c1eb0",
        "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
        "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
        "update_text": "Dependency on X3 allocated to Paul",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "created_at": "2026-12-23T07:59:34.109Z",
        "work_date": "2026-12-23T00:00:00.000Z",
        "entry_type": "System",
        "blockers": null,
        "next_action": null,
        "submission_id": null,
        "client_entry_id": null,
        "updated_at": null,
        "updated_by": null,
        "deleted_at": null,
        "deleted_by": null,
        "employee": {
          "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
        }
      },
      {
        "task_update_id": "e8f6a442-cbfe-435a-8a5c-6481809db908",
        "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
        "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
        "update_text": "Dependency on X3: Assigned → Acknowledged",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "created_at": "2026-12-23T07:59:34.087Z",
        "work_date": "2026-12-23T00:00:00.000Z",
        "entry_type": "System",
        "blockers": null,
        "next_action": null,
        "submission_id": null,
        "client_entry_id": null,
        "updated_at": null,
        "updated_by": null,
        "deleted_at": null,
        "deleted_by": null,
        "employee": {
          "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
        }
      }
    ],
    "participants": {
      "teams": [
        {
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "team_name": "Full Stack",
          "roles": [
            "owner"
          ]
        },
        {
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
          "team_name": "X3",
          "roles": [
            "dependency"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "roles": [
            "reviewer"
          ]
        }
      ]
    },
    "permissions": {
      "can_edit": true,
      "can_assign": true,
      "can_close": true,
      "can_change_status": true,
      "can_reopen": false,
      "can_cancel": true,
      "can_verify": true,
      "can_claim": false,
      "can_transfer": true,
      "can_assign_others": true,
      "can_transfer_to_employee": true,
      "can_set_reviewer": true,
      "can_plan": true,
      "can_raise_dependency": true,
      "can_log_work": true,
      "can_comment": true,
      "can_attach": true,
      "can_escalate": true,
      "can_delete": false,
      "allowed_transitions": [
        {
          "status": "Testing",
          "label": "Testing",
          "requires_reason": false
        },
        {
          "status": "In_Progress",
          "label": "In Progress",
          "requires_reason": false
        }
      ],
      "blocking_dependencies": 1
    }
  }
}
```

## GET /tasks

`GET /api/v1/tasks?view=team_open&include_permissions=true&pageSize=1`

Response 200

```json
{
  "data": [
    {
      "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
      "task_number": "TSK-0000010",
      "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
      "project_id": "a0999e1c-34e0-403d-9e14-ea061e53cb24",
      "task_title": "Coke invoice export",
      "task_description": "Invoices from X3 must reach the portal",
      "task_category": "Other",
      "created_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "assigned_to": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "assigned_by": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
      "task_date": "2026-12-17T00:00:00.000Z",
      "due_date": "2026-12-22T00:00:00.000Z",
      "priority": "High",
      "status": "Ready_for_Testing",
      "percentage_completed": 60,
      "is_blocked": false,
      "blocker_reason": null,
      "dependency_available": true,
      "source": "Manual",
      "actual_completion_date": null,
      "tested_by": null,
      "tested_at": null,
      "closed_by": null,
      "closed_at": null,
      "legacy_visible": null,
      "legacy_constant": null,
      "legacy_reason": null,
      "created_at": "2026-12-23T07:59:33.881Z",
      "updated_at": "2026-12-23T07:59:34.365Z",
      "deleted_at": null,
      "reviewer_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
      "planning": {
        "estimated_hours": 16,
        "remaining_hours": 6,
        "expected_completion_date": null,
        "next_action": "Handle credit notes",
        "updated_at": "2026-12-23T07:59:33.966Z"
      },
      "client": {
        "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "project": {
        "project_id": "a0999e1c-34e0-403d-9e14-ea061e53cb24",
        "project_code": "COKE-ERP",
        "project_name": "Coke ERP"
      },
      "team": {
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "team_name": "Full Stack"
      },
      "creator": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "assignee": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "reviewer": {
        "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "_count": {
        "task_dependencies": 1,
        "issues": 0,
        "task_attachments": 0,
        "task_updates": 5,
        "task_comments": 2
      },
      "is_overdue": true,
      "completed_at": null,
      "overdue_days": 1,
      "latest_update": {
        "task_update_id": "3e7fada7-af47-462e-b5d7-9b81201c1eb0",
        "update_text": "Dependency on X3 allocated to Paul",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "work_date": "2026-12-23T00:00:00.000Z",
        "created_at": "2026-12-23T07:59:34.109Z",
        "employee": {
          "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
        }
      },
      "days_since_last_update": 0,
      "expected_completion_date": "2026-12-22T00:00:00.000Z",
      "permissions": {
        "can_edit": true,
        "can_assign": true,
        "can_close": true,
        "can_change_status": true,
        "can_reopen": false,
        "can_cancel": true,
        "can_verify": true,
        "can_claim": false,
        "can_transfer": true,
        "can_assign_others": true,
        "can_transfer_to_employee": true,
        "can_set_reviewer": true,
        "can_plan": true,
        "can_raise_dependency": true,
        "can_log_work": true,
        "can_comment": true,
        "can_attach": true,
        "can_escalate": true,
        "can_delete": false,
        "allowed_transitions": [
          {
            "status": "Testing",
            "label": "Testing",
            "requires_reason": false
          }
        ],
        "blocking_dependencies": 1
      }
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 1,
    "total": 1,
    "totalPages": 1
  }
}
```

## GET /tasks/{id}/timeline

`GET /api/v1/tasks/6e4981e8-4f41-4ac8-b960-a3884d55e4dc/timeline?order=asc`

Response 200

```json
{
  "data": [
    {
      "id": "e08cfdad-b307-4af3-a7ab-0262da4c038d",
      "type": "created",
      "event": "task_created",
      "at": "2026-12-23T07:59:33.876Z",
      "actor": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "title": "John created the task",
      "text": null,
      "data": {
        "from_status": null,
        "to_status": "Assigned"
      }
    },
    {
      "id": "9aee6cf7-9bcf-4141-ae68-e36bfdaecd1c",
      "type": "assignment",
      "event": "assigned",
      "at": "2026-12-23T07:59:33.883Z",
      "actor": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "title": "John took the task",
      "text": null,
      "data": {
        "employee": {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        }
      }
    },
    {
      "id": "cccaebe7-92be-471e-af91-bea0ed4117b4",
      "type": "status",
      "event": "status_changed",
      "at": "2026-12-23T07:59:33.936Z",
      "actor": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "title": "John moved the task from Assigned to In Progress",
      "text": "Progress update",
      "data": {
        "from_status": "Assigned",
        "to_status": "In_Progress"
      }
    },
    {
      "id": "fbb3552a-2d24-4c84-8998-17fde4a8555f",
      "type": "work_log",
      "event": "work_logged",
      "at": "2026-12-23T07:59:33.945Z",
      "actor": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "title": "John logged work (5 h)",
      "text": "Mapping of invoice header and lines",
      "data": {
        "work_date": "2026-12-22",
        "hours_spent": 5,
        "progress_percentage": 40,
        "blockers": "VPN is slow",
        "next_action": "Test import",
        "corrected_at": null,
        "source": "Manual"
      }
    },
    {
      "id": "3b376025-3d73-4b19-bf41-a58ace5de1b0",
      "type": "work_log",
      "event": "work_logged",
      "at": "2026-12-23T07:59:33.971Z",
      "actor": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "title": "John logged work (2.5 h)",
      "text": "Tested with 20 invoices",
      "data": {
        "work_date": "2026-12-23",
        "hours_spent": 2.5,
        "progress_percentage": 60,
        "blockers": null,
        "next_action": "Handle credit notes",
        "corrected_at": "2026-12-23T07:59:33.992Z",
        "source": "Manual"
      }
    },
    {
      "id": "8e0790f7-2cae-4207-8e2f-4523b7a5a464",
      "type": "dependency",
      "event": "dependency_raised",
      "at": "2026-12-23T07:59:34.057Z",
      "actor": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "title": "John asked X3 for help",
      "text": "Enable the invoice endpoint in X3\nReason: Only the X3 team has access",
      "data": {
        "dependency_id": "8e0790f7-2cae-4207-8e2f-4523b7a5a464",
        "team": {
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
          "team_name": "X3"
        },
        "allocated_employee": {
          "employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
        },
        "status": "Acknowledged"
      }
    },
    {
      "id": "5b59da01-cd1b-49d1-a319-3ba6df0c5f3d",
      "type": "dependency",
      "event": "dependency_status_changed",
      "at": "2026-12-23T07:59:34.091Z",
      "actor": {
        "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
      },
      "title": "X3 Lead moved the X3 dependency to Acknowledged",
      "text": null,
      "data": {
        "dependency_id": "8e0790f7-2cae-4207-8e2f-4523b7a5a464",
        "team": {
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
          "team_name": "X3"
        },
        "allocated_employee": {
          "employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
        },
        "status": "Acknowledged",
        "from_status": "Assigned",
        "to_status": "Acknowledged"
      }
    },
    {
      "id": "046c1c70-4823-4e33-b89b-19226fbe4c23",
      "type": "dependency",
      "event": "dependency_changed",
      "at": "2026-12-23T07:59:34.111Z",
      "actor": {
        "employee_id": "723b30f0-d258-4db5-982f-e9b397f6eecc",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
      },
      "title": "X3 Lead accepted and assigned the dependency on X3",
      "text": null,
      "data": {
        "dependency_id": "8e0790f7-2cae-4207-8e2f-4523b7a5a464",
        "team": {
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38",
          "team_name": "X3"
        },
        "allocated_employee": {
          "employee_id": "91eb5587-48ed-4d1c-b396-21e811dae2ed",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "f9c60ccd-7e2c-42ea-984e-55542313cd38"
        },
        "status": "Acknowledged"
      }
    },
    {
      "id": "d3976a50-14e3-45e7-861c-efdcf8ff6a7c",
      "type": "comment",
      "event": "commented",
      "at": "2026-12-23T07:59:34.130Z",
      "actor": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "title": "John commented",
      "text": "Can you check the VAT rounding?",
      "data": {
        "parent_comment_id": null,
        "mentions": [
          {
            "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
            "employee_name": "FS Lead",
            "employee_code": "T0005",
            "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
          }
        ],
        "edited_at": null
      }
    },
    {
      "id": "67af0168-701c-4f16-ad73-c4e3d5205db7",
      "type": "comment",
      "event": "replied",
      "at": "2026-12-23T07:59:34.142Z",
      "actor": {
        "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "title": "FS Lead replied",
      "text": "Looks right to me",
      "data": {
        "parent_comment_id": "d3976a50-14e3-45e7-861c-efdcf8ff6a7c",
        "mentions": [],
        "edited_at": null
      }
    },
    {
      "id": "34395aed-8b56-4b63-951d-c2160173485c",
      "at": "2026-12-23T07:59:34.342Z",
      "actor": {
        "employee_id": "688c6f5d-3fc9-46cc-8820-ea6fc1e4dd08",
        "employee_name": "Sam",
        "employee_code": null,
        "team_id": null
      },
      "type": "escalation",
      "event": "escalated",
      "title": "Sam escalated the task",
      "text": "The client is waiting for this export",
      "data": {
        "notified": [
          "FS Lead"
        ]
      }
    },
    {
      "id": "3fc3d2e3-8199-4954-8cba-715f7cf9fe67",
      "type": "verification",
      "event": "sent_for_verification",
      "at": "2026-12-23T07:59:34.365Z",
      "actor": {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      "title": "John handed the task back for verification",
      "text": "Please verify with the June invoices",
      "data": {
        "from_status": "In_Progress",
        "to_status": "Ready_for_Testing"
      }
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 12,
    "totalPages": 1,
    "counts": {
      "created": 1,
      "status": 1,
      "verification": 1,
      "assignment": 1,
      "dependency": 3,
      "work_log": 2,
      "comment": 2,
      "escalation": 1
    }
  }
}
```

## GET /meta/task-lifecycle

`GET /api/v1/meta/task-lifecycle`

Response 200

```json
{
  "data": {
    "statuses": [
      {
        "status": "Draft",
        "label": "Draft",
        "closed": false,
        "meaning": "Not yet released; not claimable and left out of workload numbers.",
        "next": [
          "New",
          "Assigned",
          "In_Progress",
          "Cancelled"
        ],
        "set_by": "Task owner (assignee), contributors, creator, reviewer, Team Lead of the task team, Management, Admin",
        "requires_reason": false,
        "blocked_by_open_dependencies": false
      },
      {
        "status": "New",
        "label": "New",
        "closed": false,
        "meaning": "Released, nobody assigned.",
        "next": [
          "Assigned",
          "In_Progress",
          "On_Hold",
          "Blocked",
          "Ready_for_Testing",
          "Testing",
          "Completed",
          "Cancelled"
        ],
        "set_by": "Task owner (assignee), contributors, creator, reviewer, Team Lead of the task team, Management, Admin",
        "requires_reason": false,
        "blocked_by_open_dependencies": false
      },
      {
        "status": "Assigned",
        "label": "Assigned",
        "closed": false,
        "meaning": "Has an owner, not started. Set automatically when a New or Draft task is assigned or claimed.",
        "next": [
          "In_Progress",
          "On_Hold",
          "Blocked",
          "Ready_for_Testing",
          "Testing",
          "Completed",
          "Cancelled"
        ],
        "set_by": "Task owner (assignee), contributors, creator, reviewer, Team Lead of the task team, Management, Admin",
        "requires_reason": false,
        "blocked_by_open_dependencies": false
      },
      {
        "status": "In_Progress",
        "label": "In Progress",
        "closed": false,
        "meaning": "Being worked on. Set automatically by the first work log with progress above 0.",
        "next": [
          "Assigned",
          "On_Hold",
          "Blocked",
          "Ready_for_Testing",
          "Testing",
          "Completed",
          "Cancelled"
        ],
        "set_by": "Task owner (assignee), contributors, creator, reviewer, Team Lead of the task team, Management, Admin",
        "requires_reason": false,
        "blocked_by_open_dependencies": false
      },
      {
        "status": "On_Hold",
        "label": "On Hold",
        "closed": false,
        "meaning": "Paused on purpose.",
        "next": [
          "Assigned",
          "In_Progress",
          "Blocked",
          "Ready_for_Testing",
          "Testing",
          "Completed",
          "Cancelled"
        ],
        "set_by": "Task owner (assignee), contributors, creator, reviewer, Team Lead of the task team, Management, Admin",
        "requires_reason": false,
        "blocked_by_open_dependencies": false
      },
      {
        "status": "Blocked",
        "label": "Blocked",
        "closed": false,
        "meaning": "Cannot continue. A reason is required and is cleared when the task leaves Blocked.",
        "next": [
          "Assigned",
          "In_Progress",
          "On_Hold",
          "Ready_for_Testing",
          "Testing",
          "Completed",
          "Cancelled"
        ],
        "set_by": "Task owner (assignee), contributors, creator, reviewer, Team Lead of the task team, Management, Admin",
        "requires_reason": true,
        "blocked_by_open_dependencies": false
      },
      {
        "status": "Ready_for_Testing",
        "label": "Ready for Testing",
        "closed": false,
        "meaning": "Handed back for verification. Notifies the creator and the reviewer.",
        "next": [
          "Testing",
          "In_Progress",
          "Reopened",
          "On_Hold",
          "Blocked",
          "Completed",
          "Cancelled"
        ],
        "set_by": "Task owner (assignee), contributors, creator, reviewer, Team Lead of the task team, Management, Admin",
        "requires_reason": false,
        "blocked_by_open_dependencies": false
      },
      {
        "status": "Testing",
        "label": "Testing",
        "closed": false,
        "meaning": "Being verified. Records tested_by and tested_at.",
        "next": [
          "Ready_for_Testing",
          "In_Progress",
          "Reopened",
          "On_Hold",
          "Blocked",
          "Completed",
          "Cancelled"
        ],
        "set_by": "Task owner (assignee), contributors, creator, reviewer, Team Lead of the task team, Management, Admin",
        "requires_reason": false,
        "blocked_by_open_dependencies": false
      },
      {
        "status": "Reopened",
        "label": "Reopened",
        "closed": false,
        "meaning": "Rejected in verification, or reopened after closing.",
        "next": [
          "Assigned",
          "In_Progress",
          "On_Hold",
          "Blocked",
          "Ready_for_Testing",
          "Testing",
          "Completed",
          "Cancelled"
        ],
        "set_by": "Task owner (assignee), contributors, creator, reviewer, Team Lead of the task team, Management, Admin",
        "requires_reason": false,
        "blocked_by_open_dependencies": false
      },
      {
        "status": "Completed",
        "label": "Completed",
        "closed": true,
        "meaning": "Verified and closed. Sets 100 %, closed_by, closed_at and completed_at. Not possible with open dependencies.",
        "next": [
          "Reopened",
          "In_Progress",
          "Assigned",
          "New"
        ],
        "set_by": "Creator, reviewer (unless they are also the assignee), Management, Admin",
        "reopened_by": "Creator, reviewer (unless they are also the assignee), Management, Admin",
        "requires_reason": false,
        "blocked_by_open_dependencies": true
      },
      {
        "status": "Cancelled",
        "label": "Cancelled",
        "closed": true,
        "meaning": "Stopped without completion.",
        "next": [
          "Reopened",
          "In_Progress",
          "Assigned",
          "New"
        ],
        "set_by": "Creator, reviewer, Team Lead of the task team, Management, Admin",
        "reopened_by": "Creator, reviewer (unless they are also the assignee), Management, Admin",
        "requires_reason": false,
        "blocked_by_open_dependencies": false
      }
    ]
  }
}
```

## GET /meta/role-permissions

`GET /api/v1/meta/role-permissions`

Response 200

```json
{
  "data": [
    {
      "role": "EMPLOYEE",
      "scope": "own",
      "permissions": [
        "user:read",
        "client:read",
        "project:read",
        "task:read",
        "task:create",
        "task:update",
        "dependency:create",
        "dependency:update",
        "blocker:write",
        "submission:write",
        "meeting:read",
        "meeting:write",
        "attachment:write",
        "comment:write",
        "intake:review"
      ],
      "modules": [
        "dashboard",
        "tasks",
        "queues",
        "work_logs",
        "dependencies",
        "issues",
        "daily_updates",
        "meetings",
        "calls",
        "notifications"
      ]
    },
    {
      "role": "SCRUM_MASTER",
      "scope": "team",
      "permissions": [
        "user:read",
        "client:read",
        "project:read",
        "task:read",
        "task:create",
        "task:update",
        "dependency:create",
        "dependency:update",
        "blocker:write",
        "submission:write",
        "submission:review",
        "meeting:read",
        "meeting:write",
        "attachment:write",
        "comment:write",
        "reminder:send",
        "report:team",
        "intake:review"
      ],
      "modules": [
        "dashboard",
        "tasks",
        "queues",
        "work_logs",
        "team_status",
        "dependencies",
        "issues",
        "daily_updates",
        "meetings",
        "calls",
        "reminders",
        "reports",
        "notifications"
      ]
    },
    {
      "role": "TEAM_LEAD",
      "scope": "team",
      "permissions": [
        "user:read",
        "client:read",
        "client:read_contact",
        "project:read",
        "task:read",
        "task:create",
        "task:update",
        "task:assign",
        "dependency:create",
        "dependency:update",
        "blocker:write",
        "submission:write",
        "submission:review",
        "meeting:read",
        "meeting:write",
        "attachment:write",
        "comment:write",
        "reminder:send",
        "calendar:manage",
        "report:team",
        "intake:review"
      ],
      "modules": [
        "dashboard",
        "tasks",
        "queues",
        "work_logs",
        "team_status",
        "dependencies",
        "issues",
        "daily_updates",
        "meetings",
        "calls",
        "intake",
        "reminders",
        "calendar",
        "reports",
        "notifications"
      ]
    },
    {
      "role": "DEPARTMENT_HEAD",
      "scope": "department",
      "permissions": [
        "user:read",
        "client:read",
        "client:read_contact",
        "client:write",
        "project:read",
        "project:write",
        "task:read",
        "task:create",
        "task:update",
        "task:assign",
        "task:delete",
        "dependency:create",
        "dependency:update",
        "blocker:write",
        "submission:write",
        "submission:review",
        "meeting:read",
        "meeting:write",
        "attachment:write",
        "comment:write",
        "reminder:send",
        "calendar:manage",
        "report:team",
        "report:department",
        "intake:review"
      ],
      "modules": [
        "dashboard",
        "tasks",
        "queues",
        "work_logs",
        "team_status",
        "dependencies",
        "issues",
        "daily_updates",
        "meetings",
        "calls",
        "intake",
        "clients",
        "projects",
        "employees",
        "teams",
        "reminders",
        "calendar",
        "reports",
        "notifications"
      ]
    },
    {
      "role": "MANAGEMENT",
      "scope": "organisation",
      "permissions": [
        "user:read",
        "user:create",
        "user:update",
        "user:deactivate",
        "user:change_role",
        "client:read",
        "client:read_contact",
        "client:write",
        "project:read",
        "project:write",
        "task:read",
        "task:create",
        "task:update",
        "task:assign",
        "task:delete",
        "task:read_all",
        "dependency:create",
        "dependency:update",
        "blocker:write",
        "submission:write",
        "submission:review",
        "meeting:read",
        "meeting:write",
        "attachment:write",
        "comment:write",
        "reminder:send",
        "calendar:manage",
        "report:team",
        "report:department",
        "report:org",
        "intake:review"
      ],
      "modules": [
        "dashboard",
        "tasks",
        "queues",
        "work_logs",
        "team_status",
        "dependencies",
        "issues",
        "daily_updates",
        "meetings",
        "calls",
        "intake",
        "clients",
        "projects",
        "employees",
        "teams",
        "reminders",
        "calendar",
        "reports",
        "notifications"
      ]
    },
    {
      "role": "ADMIN",
      "scope": "organisation",
      "permissions": [
        "user:read",
        "user:create",
        "user:update",
        "user:deactivate",
        "user:change_role",
        "org:manage",
        "client:read",
        "client:read_contact",
        "client:write",
        "project:read",
        "project:write",
        "task:read",
        "task:create",
        "task:update",
        "task:assign",
        "task:delete",
        "task:read_all",
        "dependency:create",
        "dependency:update",
        "blocker:write",
        "submission:write",
        "submission:review",
        "meeting:read",
        "meeting:write",
        "attachment:write",
        "comment:write",
        "reminder:send",
        "calendar:manage",
        "report:team",
        "report:department",
        "report:org",
        "intake:review",
        "settings:working_days"
      ],
      "modules": [
        "dashboard",
        "tasks",
        "queues",
        "work_logs",
        "team_status",
        "dependencies",
        "issues",
        "daily_updates",
        "meetings",
        "calls",
        "intake",
        "clients",
        "projects",
        "employees",
        "teams",
        "reminders",
        "calendar",
        "reports",
        "notifications",
        "settings"
      ]
    },
    {
      "role": "SUPER_ADMIN",
      "scope": "organisation",
      "permissions": [
        "user:read",
        "user:create",
        "user:update",
        "user:deactivate",
        "user:change_role",
        "org:manage",
        "client:read",
        "client:read_contact",
        "client:write",
        "project:read",
        "project:write",
        "task:read",
        "task:create",
        "task:update",
        "task:assign",
        "task:delete",
        "task:read_all",
        "dependency:create",
        "dependency:update",
        "blocker:write",
        "submission:write",
        "submission:review",
        "meeting:read",
        "meeting:write",
        "attachment:write",
        "comment:write",
        "reminder:send",
        "calendar:manage",
        "report:team",
        "report:department",
        "report:org",
        "audit:read",
        "intake:review",
        "settings:manage",
        "settings:working_days",
        "settings:reminders"
      ],
      "modules": [
        "dashboard",
        "tasks",
        "queues",
        "work_logs",
        "team_status",
        "dependencies",
        "issues",
        "daily_updates",
        "meetings",
        "calls",
        "intake",
        "clients",
        "projects",
        "employees",
        "teams",
        "reminders",
        "calendar",
        "reports",
        "notifications",
        "audit",
        "settings"
      ]
    }
  ]
}
```

## GET /me/modules

`GET /api/v1/me/modules`

Response 200

```json
{
  "data": {
    "role": "SCRUM_MASTER",
    "scope": "team",
    "managed_team_ids": [],
    "scrum_team_ids": [
      "c82e8391-aac4-4039-9756-dd6a055d1e11"
    ],
    "viewable_team_ids": [
      "c82e8391-aac4-4039-9756-dd6a055d1e11"
    ],
    "task_create_team_ids": [],
    "modules": [
      {
        "key": "dashboard",
        "label": "Dashboard",
        "group": "Work",
        "api": "/dashboards/team",
        "scope": "team",
        "actions": [
          "view"
        ]
      },
      {
        "key": "tasks",
        "label": "Tasks",
        "group": "Work",
        "api": "/tasks",
        "scope": "team",
        "actions": [
          "view",
          "create",
          "update"
        ]
      },
      {
        "key": "queues",
        "label": "My queues",
        "group": "Work",
        "api": "/queues",
        "scope": "team",
        "actions": [
          "view",
          "claim"
        ]
      },
      {
        "key": "work_logs",
        "label": "Work logs",
        "group": "Work",
        "api": "/work-logs",
        "scope": "team",
        "actions": [
          "view",
          "create",
          "correct"
        ]
      },
      {
        "key": "team_status",
        "label": "Team work status",
        "group": "Work",
        "api": "/dashboards/team",
        "scope": "team",
        "actions": [
          "view"
        ]
      },
      {
        "key": "dependencies",
        "label": "Dependencies",
        "group": "Work",
        "api": "/dependencies",
        "scope": "team",
        "actions": [
          "view",
          "create",
          "update"
        ]
      },
      {
        "key": "issues",
        "label": "Issues",
        "group": "Work",
        "api": "/issues",
        "scope": "team",
        "actions": [
          "view",
          "create",
          "update"
        ]
      },
      {
        "key": "daily_updates",
        "label": "Daily updates",
        "group": "Work",
        "api": "/submissions",
        "scope": "team",
        "actions": [
          "view",
          "create",
          "review"
        ]
      },
      {
        "key": "meetings",
        "label": "Meetings",
        "group": "Work",
        "api": "/meetings",
        "scope": "team",
        "actions": [
          "view",
          "create"
        ]
      },
      {
        "key": "calls",
        "label": "Client calls",
        "group": "Work",
        "api": "/calls",
        "scope": "team",
        "actions": [
          "view",
          "create",
          "convert_to_task"
        ]
      },
      {
        "key": "reminders",
        "label": "Reminders",
        "group": "Insights",
        "api": "/reminders",
        "scope": "team",
        "actions": [
          "view",
          "send"
        ]
      },
      {
        "key": "reports",
        "label": "Reports",
        "group": "Insights",
        "api": "/reports",
        "scope": "team",
        "actions": [
          "view",
          "export"
        ]
      },
      {
        "key": "notifications",
        "label": "Notifications",
        "group": "Account",
        "api": "/notifications",
        "scope": "own",
        "actions": [
          "view"
        ]
      }
    ]
  }
}
```

## GET /submissions/day

`GET /api/v1/submissions/day?date=2026-12-22`

Response 200

```json
{
  "data": {
    "date": "2026-12-22",
    "employee": {
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
    },
    "status": "Late",
    "submission": {
      "submission_id": "5037c030-21e5-42ac-9584-3f1fb4662e90",
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "submission_date": "2026-12-22T00:00:00.000Z",
      "completed_work": "Export mapping finished",
      "work_in_progress": null,
      "new_tasks": null,
      "blockers": null,
      "dependencies": null,
      "plan_for_tomorrow": "Test with real invoices",
      "submitted_at": "2026-12-23T07:59:33.939Z",
      "updated_at": "2026-12-23T07:59:33.939Z",
      "first_submitted_at": "2026-12-23T07:59:33.939Z"
    },
    "entries": [
      {
        "task_update_id": "fbb3552a-2d24-4c84-8998-17fde4a8555f",
        "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "update_text": "Mapping of invoice header and lines",
        "progress_percentage": 40,
        "hours_spent": 5,
        "update_source": "Manual",
        "created_at": "2026-12-23T07:59:33.945Z",
        "work_date": "2026-12-22T00:00:00.000Z",
        "entry_type": "WorkLog",
        "blockers": "VPN is slow",
        "next_action": "Test import",
        "submission_id": "5037c030-21e5-42ac-9584-3f1fb4662e90",
        "client_entry_id": null,
        "updated_at": null,
        "updated_by": null,
        "deleted_at": null,
        "deleted_by": null,
        "employee": {
          "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        },
        "corrector": null,
        "task": {
          "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
          "task_number": "TSK-0000010",
          "task_title": "Coke invoice export",
          "status": "Ready_for_Testing",
          "client": {
            "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
            "client_code": "COKE",
            "client_name": "Coke"
          },
          "project": {
            "project_id": "a0999e1c-34e0-403d-9e14-ea061e53cb24",
            "project_code": "COKE-ERP",
            "project_name": "Coke ERP"
          },
          "team": {
            "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
            "team_name": "Full Stack"
          }
        }
      }
    ],
    "total_hours": 5
  }
}
```

## GET /submissions/status

`GET /api/v1/submissions/status?from=2026-12-22&to=2026-12-23`

Response 200

```json
{
  "data": [
    {
      "date": "2026-12-23",
      "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
      "employee_name": "FS Lead",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
      "team_name": "Full Stack",
      "status": "Pending",
      "submission_id": null,
      "submitted_at": null,
      "hours_logged": 0,
      "entry_count": 0,
      "tasks_worked": 0
    },
    {
      "date": "2026-12-23",
      "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
      "employee_name": "John",
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
      "team_name": "Full Stack",
      "status": "InProgress",
      "submission_id": null,
      "submitted_at": null,
      "hours_logged": 2.5,
      "entry_count": 1,
      "tasks_worked": 1
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 3,
    "totalPages": 1,
    "from": "2026-12-22",
    "to": "2026-12-23",
    "counts": {
      "Pending": 1,
      "InProgress": 1,
      "Late": 1
    }
  }
}
```

## GET /submissions/missing

`GET /api/v1/submissions/missing?date=2026-12-23`

Response 200

```json
{
  "data": {
    "date": "2026-12-23",
    "is_working_day": true,
    "holiday": null,
    "count": 2,
    "employees": [
      {
        "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "email": "fs.lead@tema-systems.com",
        "team": {
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "team_name": "Full Stack"
        },
        "status": "Pending"
      },
      {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "email": "john@tema-systems.com",
        "team": {
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
          "team_name": "Full Stack"
        },
        "status": "InProgress"
      }
    ],
    "on_leave": [],
    "exempt": []
  }
}
```

## GET /reports/daily-updates

`GET /api/v1/reports/daily-updates?from=2026-12-22&to=2026-12-23&page=1&pageSize=20`

Response 200

```json
{
  "data": {
    "from": "2026-12-22",
    "to": "2026-12-23",
    "rows": [
      {
        "submission_id": "5037c030-21e5-42ac-9584-3f1fb4662e90",
        "submission_date": "2026-12-22T00:00:00.000Z",
        "submitted_at": "2026-12-23T07:59:33.939Z",
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "team_name": "Full Stack",
        "completed_work": "Export mapping finished",
        "work_in_progress": null,
        "new_tasks": null,
        "blockers": null,
        "dependencies": null,
        "plan_for_tomorrow": "Test with real invoices",
        "hours_logged": 5,
        "tasks_updated": 1,
        "next_planned_activities": "Test with real invoices\nTSK-0000010: Handle credit notes",
        "blocked_tasks": [],
        "open_tasks_outlook": [
          {
            "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
            "task_number": "TSK-0000010",
            "task_title": "Coke invoice export",
            "status": "Ready for Testing",
            "percentage_completed": 60,
            "due_date": "2026-12-22T00:00:00.000Z",
            "expected_completion_date": "2026-12-22T00:00:00.000Z",
            "next_action": "Handle credit notes",
            "remaining_hours": 6,
            "blocker_reason": null,
            "client_name": "Coke",
            "overdue_days": 1
          }
        ]
      }
    ]
  },
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

## GET /reports/task-ageing

`GET /api/v1/reports/task-ageing?page=1&pageSize=20`

Response 200

```json
{
  "data": {
    "buckets": [
      {
        "bucket": "0-7",
        "from_days": 0,
        "to_days": 7,
        "tasks": 1,
        "overdue": 1
      },
      {
        "bucket": "8-14",
        "from_days": 8,
        "to_days": 14,
        "tasks": 0,
        "overdue": 0
      },
      {
        "bucket": "15-30",
        "from_days": 15,
        "to_days": 30,
        "tasks": 0,
        "overdue": 0
      },
      {
        "bucket": "31-60",
        "from_days": 31,
        "to_days": 60,
        "tasks": 0,
        "overdue": 0
      },
      {
        "bucket": "61+",
        "from_days": 61,
        "to_days": null,
        "tasks": 0,
        "overdue": 0
      }
    ],
    "rows": [
      {
        "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
        "task_number": "TSK-0000010",
        "task_title": "Coke invoice export",
        "status": "Ready_for_Testing",
        "priority": "High",
        "client_name": "Coke",
        "project_name": "Coke ERP",
        "team_name": "Full Stack",
        "assigned_to": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "assignee_name": "John",
        "created_at": "2026-12-23T07:59:33.881Z",
        "due_date": "2026-12-22T00:00:00.000Z",
        "percentage_completed": 60,
        "age_days": 6,
        "days_in_status": 0,
        "days_since_last_work": 0,
        "overdue_days": 1
      }
    ]
  },
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

## GET /reports/blockers

`GET /api/v1/reports/blockers?page=1&pageSize=20`

Response 200

```json
{
  "data": {
    "counts": {
      "task": 0,
      "dependency": 1,
      "issue": 0
    },
    "rows": [
      {
        "kind": "dependency",
        "id": "8e0790f7-2cae-4207-8e2f-4523b7a5a464",
        "task_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
        "description": "Enable the invoice endpoint in X3",
        "waiting_on_team": "X3",
        "waiting_on_employee": "Paul",
        "status": "Acknowledged",
        "due_date": "2026-12-26T00:00:00.000Z",
        "since": "2026-12-23T07:59:34.057Z",
        "client_id": "3b363fb3-09e6-4eac-b53a-938f24f18e99",
        "task_number": "TSK-0000010",
        "task_title": "Coke invoice export",
        "client_name": "Coke",
        "days_open": 0,
        "overdue_days": 0
      }
    ]
  },
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

## GET /reports/submission-compliance

`GET /api/v1/reports/submission-compliance?from=2026-12-22&to=2026-12-23`

Response 200

```json
{
  "data": {
    "from": "2026-12-22",
    "to": "2026-12-23",
    "totals": {
      "expected_days": 1,
      "submitted": 0,
      "late": 1,
      "missing": 0,
      "on_leave": 0,
      "exempt": 0,
      "compliance_percent": 100
    },
    "rows": [
      {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "team_name": "Full Stack",
        "expected_days": 1,
        "submitted": 0,
        "late": 1,
        "missing": 0,
        "on_leave": 0,
        "holidays": 0,
        "exempt": 0,
        "hours_logged": 7.5,
        "last_submission_date": "2026-12-22",
        "compliance_percent": 100,
        "on_time_percent": 0
      },
      {
        "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
        "employee_name": "FS Lead",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "team_name": "Full Stack",
        "expected_days": 0,
        "submitted": 0,
        "late": 0,
        "missing": 0,
        "on_leave": 0,
        "holidays": 0,
        "exempt": 0,
        "hours_logged": 0,
        "last_submission_date": null,
        "compliance_percent": null,
        "on_time_percent": null
      }
    ]
  }
}
```

## GET /reports/effort

`GET /api/v1/reports/effort?group_by=project`

Response 200

```json
{
  "data": {
    "group_by": "project",
    "bucket": "all",
    "totals": {
      "tasks": 1,
      "tasks_without_estimate": 0,
      "estimated_hours": 16,
      "actual_hours": 7.5,
      "remaining_hours": 6
    },
    "rows": [
      {
        "key": "a0999e1c-34e0-403d-9e14-ea061e53cb24",
        "label": "Coke ERP",
        "tasks": 1,
        "tasks_without_estimate": 0,
        "estimated_hours": 16,
        "actual_hours": 7.5,
        "remaining_hours": 6,
        "forecast_variance_hours": -2.5
      }
    ]
  }
}
```

## GET /reports/data-quality

`GET /api/v1/reports/data-quality`

Response 200

```json
{
  "data": {
    "issues_found": 6,
    "rows": [
      {
        "key": "teams_without_department",
        "label": "Active teams without a department (missing from department dashboards)",
        "count": 0,
        "items": []
      },
      {
        "key": "teams_without_lead",
        "label": "Active teams without a Team Lead (nobody is told about transfers and dependencies)",
        "count": 1,
        "items": [
          {
            "id": "57bda4f8-2622-46de-801f-a508740b58c2",
            "name": "QA"
          }
        ]
      }
    ]
  }
}
```

## GET /notifications

`GET /api/v1/notifications?pageSize=3`

Response 200

```json
{
  "data": [
    {
      "notification_id": "d314618d-1693-4548-8ed9-13d00841d116",
      "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
      "title": "TSK-0000010 is ready for your verification",
      "message": "John: Please verify with the June invoices",
      "related_entity_type": "task",
      "related_entity_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
      "status": "Unread",
      "created_at": "2026-12-23T07:59:34.375Z",
      "read_at": null
    },
    {
      "notification_id": "3626d6f8-116c-498c-8243-52fbf7aea78c",
      "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
      "title": "TSK-0000010 escalated by Sam",
      "message": "\"Coke invoice export\": The client is waiting for this export",
      "related_entity_type": "task",
      "related_entity_id": "6e4981e8-4f41-4ac8-b960-a3884d55e4dc",
      "status": "Unread",
      "created_at": "2026-12-23T07:59:34.341Z",
      "read_at": null
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 3,
    "total": 7,
    "totalPages": 3,
    "unread": 7
  }
}
```

## GET /dashboards/team

`GET /api/v1/dashboards/team`

Response 200

```json
{
  "data": {
    "summary": {
      "total_tasks": 1,
      "open_tasks": 1,
      "completed_tasks": 0,
      "in_progress_tasks": 0,
      "pending_verification_tasks": 1,
      "blocked_tasks": 0,
      "overdue_tasks": 1
    },
    "teams": [
      {
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
        "team_name": "Full Stack",
        "total_tasks": 1,
        "completed_tasks": 0,
        "in_progress_tasks": 0,
        "blocked_tasks": 0,
        "overdue_tasks": 1,
        "open_tasks": 1,
        "pending_verification_tasks": 1,
        "task_filter": {
          "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
        },
        "drilldown": {
          "total_tasks": "/tasks?team_id=c82e8391-aac4-4039-9756-dd6a055d1e11&bucket=all",
          "open_tasks": "/tasks?team_id=c82e8391-aac4-4039-9756-dd6a055d1e11&bucket=open",
          "completed_tasks": "/tasks?team_id=c82e8391-aac4-4039-9756-dd6a055d1e11&bucket=completed",
          "in_progress_tasks": "/tasks?team_id=c82e8391-aac4-4039-9756-dd6a055d1e11&bucket=in_progress",
          "blocked_tasks": "/tasks?team_id=c82e8391-aac4-4039-9756-dd6a055d1e11&bucket=blocked",
          "overdue_tasks": "/tasks?team_id=c82e8391-aac4-4039-9756-dd6a055d1e11&bucket=overdue",
          "pending_verification_tasks": "/tasks?team_id=c82e8391-aac4-4039-9756-dd6a055d1e11&bucket=pending_verification"
        }
      }
    ],
    "employees": [
      {
        "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
        "employee_name": "FS Lead",
        "email": "fs.lead@tema-systems.com",
        "team_name": "Full Stack",
        "total_tasks": 0,
        "completed_tasks": 0,
        "in_progress_tasks": 0,
        "blocked_tasks": 0,
        "overdue_tasks": 0,
        "open_tasks": 0,
        "remaining_effort_hours": 0,
        "remaining_effort_days": 0,
        "estimated_open_tasks": 0,
        "unestimated_open_tasks": 0,
        "next_expected_completion": null,
        "hours_logged_last_7_days": 0,
        "task_filter": {
          "assigned_to": "03e0ac28-c467-45c5-be21-3e5f7b887ac5"
        },
        "drilldown": {
          "total_tasks": "/tasks?assigned_to=03e0ac28-c467-45c5-be21-3e5f7b887ac5&bucket=all",
          "open_tasks": "/tasks?assigned_to=03e0ac28-c467-45c5-be21-3e5f7b887ac5&bucket=open",
          "completed_tasks": "/tasks?assigned_to=03e0ac28-c467-45c5-be21-3e5f7b887ac5&bucket=completed",
          "in_progress_tasks": "/tasks?assigned_to=03e0ac28-c467-45c5-be21-3e5f7b887ac5&bucket=in_progress",
          "blocked_tasks": "/tasks?assigned_to=03e0ac28-c467-45c5-be21-3e5f7b887ac5&bucket=blocked",
          "overdue_tasks": "/tasks?assigned_to=03e0ac28-c467-45c5-be21-3e5f7b887ac5&bucket=overdue"
        }
      },
      {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "email": "john@tema-systems.com",
        "team_name": "Full Stack",
        "total_tasks": 1,
        "completed_tasks": 0,
        "in_progress_tasks": 0,
        "blocked_tasks": 0,
        "overdue_tasks": 1,
        "open_tasks": 1,
        "remaining_effort_hours": 6,
        "remaining_effort_days": 0.8,
        "estimated_open_tasks": 1,
        "unestimated_open_tasks": 0,
        "next_expected_completion": null,
        "hours_logged_last_7_days": 7.5,
        "task_filter": {
          "assigned_to": "96831b8e-954a-43b1-9ad9-328e6f2e03bb"
        },
        "drilldown": {
          "total_tasks": "/tasks?assigned_to=96831b8e-954a-43b1-9ad9-328e6f2e03bb&bucket=all",
          "open_tasks": "/tasks?assigned_to=96831b8e-954a-43b1-9ad9-328e6f2e03bb&bucket=open",
          "completed_tasks": "/tasks?assigned_to=96831b8e-954a-43b1-9ad9-328e6f2e03bb&bucket=completed",
          "in_progress_tasks": "/tasks?assigned_to=96831b8e-954a-43b1-9ad9-328e6f2e03bb&bucket=in_progress",
          "blocked_tasks": "/tasks?assigned_to=96831b8e-954a-43b1-9ad9-328e6f2e03bb&bucket=blocked",
          "overdue_tasks": "/tasks?assigned_to=96831b8e-954a-43b1-9ad9-328e6f2e03bb&bucket=overdue"
        }
      }
    ],
    "dependencies_received": {
      "by_status": {},
      "awaiting_allocation": 0,
      "overdue": 0
    },
    "missing_daily_submission_today": [
      {
        "employee_id": "03e0ac28-c467-45c5-be21-3e5f7b887ac5",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      },
      {
        "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11"
      }
    ],
    "daily_submissions_today": {
      "date": "2026-12-23",
      "expected": 2,
      "submitted": 0,
      "missing": 2,
      "on_leave": 0,
      "exempt": 0,
      "non_working": 0
    }
  }
}
```

## PUT /settings/{key}

`PUT /api/v1/settings/calendar.weeklyOffDays`

Request

```json
{
  "value": [
    0,
    6
  ]
}
```

Response 200

```json
{
  "data": {
    "setting_id": "12a5d2ea-71f6-4882-a3a4-dd671466f042",
    "setting_key": "calendar.weeklyOffDays",
    "setting_value": [
      0,
      6
    ],
    "description": "Weekly non-working days (0 = Sunday … 6 = Saturday)",
    "is_secret": false,
    "updated_by": "3142dedd-9180-453f-8ab4-05fe1ec2a0ac",
    "created_at": "2026-12-23T07:59:33.850Z",
    "updated_at": "2026-12-23T07:59:34.541Z"
  }
}
```

## GET /settings

`GET /api/v1/settings`

Response 200

```json
{
  "data": [
    {
      "setting_key": "calendar.weeklyOffDays",
      "setting_value": [
        0,
        6
      ],
      "description": "Weekly non-working days (0 = Sunday … 6 = Saturday)",
      "is_default": false,
      "writable": true
    },
    {
      "setting_key": "reminders.overdue",
      "setting_value": {
        "enabled": false
      },
      "description": "Automatic messages about overdue tasks and dependencies on working days",
      "is_default": true,
      "writable": false
    }
  ]
}
```

## PUT /employees/{id}/roles

`PUT /api/v1/employees/96831b8e-954a-43b1-9ad9-328e6f2e03bb/roles`

Request

```json
{
  "role_ids": [
    "5f95371e-29dd-406a-a9d1-e960588ae7a6",
    "1ffad794-4a78-49cb-853d-4ead760802ef"
  ],
  "primary_role_id": "5f95371e-29dd-406a-a9d1-e960588ae7a6"
}
```

Response 200

```json
{
  "data": {
    "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "employee_code": "T0007",
    "employee_name": "John",
    "email": "john@tema-systems.com",
    "department_id": "359c8a95-87f9-44f3-81a8-586b12fb37b0",
    "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
    "reporting_manager_id": null,
    "account_status": "Active",
    "created_at": "2026-12-23T07:59:33.726Z",
    "department": {
      "department_id": "359c8a95-87f9-44f3-81a8-586b12fb37b0",
      "department_name": "Engineering"
    },
    "team": {
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
      "team_name": "Full Stack"
    },
    "reporting_manager": null,
    "employee_roles": [
      {
        "is_primary": false,
        "role": {
          "role_id": "1ffad794-4a78-49cb-853d-4ead760802ef",
          "role_name": "Scrum Master"
        }
      },
      {
        "is_primary": true,
        "role": {
          "role_id": "5f95371e-29dd-406a-a9d1-e960588ae7a6",
          "role_name": "Employee"
        }
      }
    ],
    "deleted_at": null,
    "teams_led": [],
    "api_role": "SCRUM_MASTER",
    "roles": [
      {
        "role_id": "5f95371e-29dd-406a-a9d1-e960588ae7a6",
        "role_name": "Employee",
        "api_role": "EMPLOYEE",
        "is_primary": true
      },
      {
        "role_id": "1ffad794-4a78-49cb-853d-4ead760802ef",
        "role_name": "Scrum Master",
        "api_role": "SCRUM_MASTER",
        "is_primary": false
      }
    ],
    "primary_role_id": "5f95371e-29dd-406a-a9d1-e960588ae7a6",
    "has_login": true,
    "last_login_at": "2026-12-23T07:59:33.857Z",
    "kept_roles": []
  }
}
```

## GET /auth/me

`GET /api/v1/auth/me`

Response 200

```json
{
  "employee": {
    "employee_id": "96831b8e-954a-43b1-9ad9-328e6f2e03bb",
    "employee_code": "T0007",
    "employee_name": "John",
    "email": "john@tema-systems.com",
    "department_id": "359c8a95-87f9-44f3-81a8-586b12fb37b0",
    "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
    "reporting_manager_id": null,
    "account_status": "Active",
    "created_at": "2026-12-23T07:59:33.726Z",
    "department": {
      "department_id": "359c8a95-87f9-44f3-81a8-586b12fb37b0",
      "department_name": "Engineering"
    },
    "team": {
      "team_id": "c82e8391-aac4-4039-9756-dd6a055d1e11",
      "team_name": "Full Stack"
    },
    "reporting_manager": null,
    "employee_roles": [
      {
        "is_primary": false,
        "role": {
          "role_id": "1ffad794-4a78-49cb-853d-4ead760802ef",
          "role_name": "Scrum Master"
        }
      },
      {
        "is_primary": true,
        "role": {
          "role_id": "5f95371e-29dd-406a-a9d1-e960588ae7a6",
          "role_name": "Employee"
        }
      }
    ]
  },
  "role": "SCRUM_MASTER",
  "managed_team_ids": [],
  "permissions": [
    "user:read",
    "client:read"
  ],
  "roles": [
    {
      "role_id": "5f95371e-29dd-406a-a9d1-e960588ae7a6",
      "role_name": "Employee",
      "api_role": "EMPLOYEE",
      "is_primary": true
    },
    {
      "role_id": "1ffad794-4a78-49cb-853d-4ead760802ef",
      "role_name": "Scrum Master",
      "api_role": "SCRUM_MASTER",
      "is_primary": false
    }
  ],
  "primary_role_id": "5f95371e-29dd-406a-a9d1-e960588ae7a6",
  "scrum_team_ids": [],
  "viewable_team_ids": [],
  "task_create_team_ids": [
    "c82e8391-aac4-4039-9756-dd6a055d1e11"
  ],
  "modules": [
    {
      "key": "dashboard",
      "label": "Dashboard",
      "group": "Work",
      "api": "/dashboards/team",
      "scope": "team",
      "actions": [
        "view"
      ]
    },
    {
      "key": "tasks",
      "label": "Tasks",
      "group": "Work",
      "api": "/tasks",
      "scope": "team",
      "actions": [
        "view",
        "create"
      ]
    }
  ]
}
```
