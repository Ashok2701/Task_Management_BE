# TEMA NEXUS – request and response examples

Recorded from the running API (`npm run docs:examples`), with test data. Long lists are cut to two rows.
All calls need `Authorization: Bearer <accessToken>`.

## PUT /employees/{id}/scrum-teams

`PUT /api/v1/employees/bda9bb40-1d9f-4705-b399-8eac94fe8ae4/scrum-teams`

Request

```json
{
  "team_ids": [
    "889eba98-788b-4a9e-bbc4-aee87e39240b"
  ]
}
```

Response 200

```json
{
  "data": {
    "employee_id": "bda9bb40-1d9f-4705-b399-8eac94fe8ae4",
    "has_scrum_master_role": true,
    "teams": [
      {
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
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
  "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
  "project_id": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
  "assigned_to": "5cbb0978-813e-4388-872b-274f6af66feb",
  "reviewer_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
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
    "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
    "task_number": "TSK-0000004",
    "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
    "project_id": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
    "task_title": "Coke invoice export",
    "task_description": "Invoices from X3 must reach the portal",
    "task_category": "Other",
    "created_by": "5cbb0978-813e-4388-872b-274f6af66feb",
    "assigned_to": "5cbb0978-813e-4388-872b-274f6af66feb",
    "assigned_by": "5cbb0978-813e-4388-872b-274f6af66feb",
    "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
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
    "created_at": "2026-12-23T11:37:53.464Z",
    "updated_at": "2026-12-23T11:37:53.464Z",
    "deleted_at": null,
    "reviewer_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
    "planning": {
      "estimated_hours": 16,
      "remaining_hours": null,
      "expected_completion_date": null,
      "next_action": null,
      "updated_at": "2026-12-23T11:37:53.476Z"
    },
    "client": {
      "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
      "client_code": "COKE",
      "client_name": "Coke"
    },
    "project": {
      "project_id": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
      "project_code": "COKE-ERP",
      "project_name": "Coke ERP"
    },
    "team": {
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
      "team_name": "Full Stack"
    },
    "creator": {
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "assignee": {
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "reviewer": {
      "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
      "employee_name": "FS Lead",
      "employee_code": "T0005",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "_count": {
      "task_dependencies": 0,
      "issues": 0,
      "task_attachments": 0,
      "task_updates": 0,
      "task_comments": 0
    },
    "assigner": {
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "1a056f51-a92a-4a4c-98aa-5ddf5d824d79",
        "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
        "assigned_by": "5cbb0978-813e-4388-872b-274f6af66feb",
        "assigned_at": "2026-12-23T11:37:53.468Z",
        "unassigned_at": null,
        "assignment_note": null,
        "employee": {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
        },
        "assigner": {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
        },
        "team": {
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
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
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
          "team_name": "Full Stack",
          "roles": [
            "owner"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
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
      "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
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
    "submission_id": "74ba6699-b798-4162-a4cc-27bc7c1f66b6",
    "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
    "submission_date": "2026-12-22T00:00:00.000Z",
    "completed_work": "Export mapping finished",
    "work_in_progress": null,
    "new_tasks": null,
    "blockers": null,
    "dependencies": null,
    "plan_for_tomorrow": "Test with real invoices",
    "submitted_at": "2026-12-23T11:37:53.529Z",
    "updated_at": "2026-12-23T11:37:53.529Z",
    "first_submitted_at": "2026-12-23T11:37:53.529Z",
    "employee": {
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
      "team": {
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
        "team_name": "Full Stack"
      }
    },
    "task_updates": [
      {
        "task_update_id": "601613d0-b9cb-47d7-8b66-7583b1fa80a5",
        "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "update_text": "Mapping of invoice header and lines",
        "progress_percentage": 40,
        "hours_spent": 5,
        "update_source": "Manual",
        "created_at": "2026-12-23T11:37:53.537Z",
        "work_date": "2026-12-22T00:00:00.000Z",
        "entry_type": "WorkLog",
        "blockers": "VPN is slow",
        "next_action": "Test import",
        "submission_id": "74ba6699-b798-4162-a4cc-27bc7c1f66b6",
        "client_entry_id": null,
        "updated_at": null,
        "updated_by": null,
        "deleted_at": null,
        "deleted_by": null,
        "employee": {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
        },
        "corrector": null,
        "task": {
          "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
          "task_number": "TSK-0000004",
          "task_title": "Coke invoice export",
          "status": "Assigned",
          "client": {
            "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
            "client_code": "COKE",
            "client_name": "Coke"
          },
          "project": {
            "project_id": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
            "project_code": "COKE-ERP",
            "project_name": "Coke ERP"
          },
          "team": {
            "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
            "team_name": "Full Stack"
          }
        },
        "planning": {
          "estimated_hours": 16,
          "remaining_hours": null,
          "expected_completion_date": null,
          "next_action": "Test import",
          "updated_at": "2026-12-23T11:37:53.525Z"
        }
      }
    ],
    "day_entries": [
      {
        "task_update_id": "601613d0-b9cb-47d7-8b66-7583b1fa80a5",
        "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "update_text": "Mapping of invoice header and lines",
        "progress_percentage": 40,
        "hours_spent": 5,
        "update_source": "Manual",
        "created_at": "2026-12-23T11:37:53.537Z",
        "work_date": "2026-12-22T00:00:00.000Z",
        "entry_type": "WorkLog",
        "blockers": "VPN is slow",
        "next_action": "Test import",
        "submission_id": "74ba6699-b798-4162-a4cc-27bc7c1f66b6",
        "client_entry_id": null,
        "updated_at": null,
        "updated_by": null,
        "deleted_at": null,
        "deleted_by": null,
        "employee": {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
        },
        "corrector": null,
        "task": {
          "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
          "task_number": "TSK-0000004",
          "task_title": "Coke invoice export",
          "status": "In_Progress",
          "client": {
            "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
            "client_code": "COKE",
            "client_name": "Coke"
          },
          "project": {
            "project_id": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
            "project_code": "COKE-ERP",
            "project_name": "Coke ERP"
          },
          "team": {
            "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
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

`POST /api/v1/tasks/45e3aae8-fe71-47b5-9454-f332ff77da96/updates`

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
    "task_update_id": "4d82a9ca-004b-4e82-a1b2-978524dde8d1",
    "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
    "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
    "update_text": "Tested with 20 invoices",
    "progress_percentage": 60,
    "hours_spent": 3,
    "update_source": "Manual",
    "created_at": "2026-12-23T11:37:53.566Z",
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
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "corrector": null,
    "task": {
      "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
      "task_number": "TSK-0000004",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "client": {
        "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "project": {
        "project_id": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
        "project_code": "COKE-ERP",
        "project_name": "Coke ERP"
      },
      "team": {
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
        "team_name": "Full Stack"
      }
    },
    "planning": {
      "estimated_hours": 16,
      "remaining_hours": 6,
      "expected_completion_date": null,
      "next_action": "Handle credit notes",
      "updated_at": "2026-12-23T11:37:53.560Z"
    }
  }
}
```

## PATCH /tasks/{id}/updates/{updateId}

`PATCH /api/v1/tasks/45e3aae8-fe71-47b5-9454-f332ff77da96/updates/4d82a9ca-004b-4e82-a1b2-978524dde8d1`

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
    "task_update_id": "4d82a9ca-004b-4e82-a1b2-978524dde8d1",
    "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
    "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
    "update_text": "Tested with 20 invoices",
    "progress_percentage": 60,
    "hours_spent": 2.5,
    "update_source": "Manual",
    "created_at": "2026-12-23T11:37:53.566Z",
    "work_date": "2026-12-23T00:00:00.000Z",
    "entry_type": "WorkLog",
    "blockers": null,
    "next_action": "Handle credit notes",
    "submission_id": null,
    "client_entry_id": "6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21",
    "updated_at": "2026-12-23T11:37:53.589Z",
    "updated_by": "5cbb0978-813e-4388-872b-274f6af66feb",
    "deleted_at": null,
    "deleted_by": null,
    "employee": {
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "corrector": {
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "task": {
      "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
      "task_number": "TSK-0000004",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "client": {
        "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "project": {
        "project_id": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
        "project_code": "COKE-ERP",
        "project_name": "Coke ERP"
      },
      "team": {
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
        "team_name": "Full Stack"
      }
    }
  }
}
```

## GET /tasks/{id}/updates

`GET /api/v1/tasks/45e3aae8-fe71-47b5-9454-f332ff77da96/updates`

Response 200

```json
{
  "data": [
    {
      "task_update_id": "4d82a9ca-004b-4e82-a1b2-978524dde8d1",
      "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "update_text": "Tested with 20 invoices",
      "progress_percentage": 60,
      "hours_spent": 2.5,
      "update_source": "Manual",
      "created_at": "2026-12-23T11:37:53.566Z",
      "work_date": "2026-12-23T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": null,
      "next_action": "Handle credit notes",
      "submission_id": null,
      "client_entry_id": "6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21",
      "updated_at": "2026-12-23T11:37:53.589Z",
      "updated_by": "5cbb0978-813e-4388-872b-274f6af66feb",
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "corrector": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      }
    },
    {
      "task_update_id": "601613d0-b9cb-47d7-8b66-7583b1fa80a5",
      "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "update_text": "Mapping of invoice header and lines",
      "progress_percentage": 40,
      "hours_spent": 5,
      "update_source": "Manual",
      "created_at": "2026-12-23T11:37:53.537Z",
      "work_date": "2026-12-22T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": "VPN is slow",
      "next_action": "Test import",
      "submission_id": "74ba6699-b798-4162-a4cc-27bc7c1f66b6",
      "client_entry_id": null,
      "updated_at": null,
      "updated_by": null,
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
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

`GET /api/v1/tasks/45e3aae8-fe71-47b5-9454-f332ff77da96/updates/4d82a9ca-004b-4e82-a1b2-978524dde8d1/history`

Response 200

```json
{
  "data": {
    "entry": {
      "task_update_id": "4d82a9ca-004b-4e82-a1b2-978524dde8d1",
      "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "update_text": "Tested with 20 invoices",
      "progress_percentage": 60,
      "hours_spent": 2.5,
      "update_source": "Manual",
      "created_at": "2026-12-23T11:37:53.566Z",
      "work_date": "2026-12-23T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": null,
      "next_action": "Handle credit notes",
      "submission_id": null,
      "client_entry_id": "6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21",
      "updated_at": "2026-12-23T11:37:53.589Z",
      "updated_by": "5cbb0978-813e-4388-872b-274f6af66feb",
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "corrector": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "task": {
        "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
        "task_number": "TSK-0000004",
        "task_title": "Coke invoice export",
        "status": "In_Progress",
        "client": {
          "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
          "client_code": "COKE",
          "client_name": "Coke"
        },
        "project": {
          "project_id": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
          "project_code": "COKE-ERP",
          "project_name": "Coke ERP"
        },
        "team": {
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
          "team_name": "Full Stack"
        }
      }
    },
    "corrections": [
      {
        "audit_log_id": "9381d4ec-cc90-40bd-bfe0-474a311acb0e",
        "action": "WORK_LOG_CORRECT",
        "old_values": {
          "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
          "hours_spent": 3
        },
        "new_values": {
          "reason": "Lunch counted by mistake",
          "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
          "hours_spent": 2.5
        },
        "occurred_at": "2026-12-23T11:37:53.593Z",
        "actor": {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
        }
      }
    ]
  }
}
```

## GET /work-logs

`GET /api/v1/work-logs?from=2026-12-22&to=2026-12-23&team_id=889eba98-788b-4a9e-bbc4-aee87e39240b`

Response 200

```json
{
  "data": [
    {
      "task_update_id": "4d82a9ca-004b-4e82-a1b2-978524dde8d1",
      "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "update_text": "Tested with 20 invoices",
      "progress_percentage": 60,
      "hours_spent": 2.5,
      "update_source": "Manual",
      "created_at": "2026-12-23T11:37:53.566Z",
      "work_date": "2026-12-23T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": null,
      "next_action": "Handle credit notes",
      "submission_id": null,
      "client_entry_id": "6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21",
      "updated_at": "2026-12-23T11:37:53.589Z",
      "updated_by": "5cbb0978-813e-4388-872b-274f6af66feb",
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "corrector": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "task": {
        "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
        "task_number": "TSK-0000004",
        "task_title": "Coke invoice export",
        "status": "In_Progress",
        "client": {
          "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
          "client_code": "COKE",
          "client_name": "Coke"
        },
        "project": {
          "project_id": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
          "project_code": "COKE-ERP",
          "project_name": "Coke ERP"
        },
        "team": {
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
          "team_name": "Full Stack"
        }
      }
    },
    {
      "task_update_id": "601613d0-b9cb-47d7-8b66-7583b1fa80a5",
      "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "update_text": "Mapping of invoice header and lines",
      "progress_percentage": 40,
      "hours_spent": 5,
      "update_source": "Manual",
      "created_at": "2026-12-23T11:37:53.537Z",
      "work_date": "2026-12-22T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": "VPN is slow",
      "next_action": "Test import",
      "submission_id": "74ba6699-b798-4162-a4cc-27bc7c1f66b6",
      "client_entry_id": null,
      "updated_at": null,
      "updated_by": null,
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "corrector": null,
      "task": {
        "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
        "task_number": "TSK-0000004",
        "task_title": "Coke invoice export",
        "status": "In_Progress",
        "client": {
          "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
          "client_code": "COKE",
          "client_name": "Coke"
        },
        "project": {
          "project_id": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
          "project_code": "COKE-ERP",
          "project_name": "Coke ERP"
        },
        "team": {
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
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

`GET /api/v1/work-logs/summary?from=2026-12-22&to=2026-12-23&group_by=project&sort=hours&order=desc&page=1&pageSize=20`

Response 200

```json
{
  "data": {
    "from": "2026-12-22",
    "to": "2026-12-23",
    "group_by": "project",
    "total_hours": 7.5,
    "rows": [
      {
        "key": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
        "label": "Coke ERP",
        "hours": 7.5,
        "entries": 2,
        "entries_without_hours": 0,
        "tasks": 1,
        "employees": 1,
        "days": 2,
        "drilldown": {
          "entries": "/work-logs?project_id=736fcab5-d5fa-4342-b4a9-8a373f81a908&from=2026-12-22&to=2026-12-23"
        }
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

`POST /api/v1/tasks/45e3aae8-fe71-47b5-9454-f332ff77da96/dependencies`

Request

```json
{
  "dependency_team_id": "79845bff-853f-4550-97b9-8f911432ba79",
  "dependency_description": "Enable the invoice endpoint in X3",
  "reason": "Only the X3 team has access",
  "due_date": "2026-12-26"
}
```

Response 201

```json
{
  "data": {
    "dependency_id": "2b5fbf39-132b-4885-bf5b-bbf1ed2cbca8",
    "main_task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
    "dependency_team_id": "79845bff-853f-4550-97b9-8f911432ba79",
    "allocated_employee_id": null,
    "dependency_description": "Enable the invoice endpoint in X3",
    "status": "Assigned",
    "assigned_by": "5cbb0978-813e-4388-872b-274f6af66feb",
    "assigned_at": "2026-12-23T11:37:53.657Z",
    "due_date": "2026-12-26T00:00:00.000Z",
    "completed_at": null,
    "created_at": "2026-12-23T11:37:53.657Z",
    "updated_at": "2026-12-23T11:37:53.657Z",
    "reason": "Only the X3 team has access",
    "acknowledged_at": null,
    "acknowledged_by": null,
    "main_task": {
      "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
      "task_number": "TSK-0000004",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "priority": "High",
      "due_date": "2026-12-22T00:00:00.000Z",
      "created_by": "5cbb0978-813e-4388-872b-274f6af66feb",
      "assigned_to": "5cbb0978-813e-4388-872b-274f6af66feb",
      "client": {
        "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "team": {
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
        "team_name": "Full Stack"
      }
    },
    "allocated_employee": null,
    "assigner": {
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "acknowledger": null,
    "dependency_team": {
      "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
      "team_name": "X3",
      "team_lead_employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34"
    },
    "is_overdue": false,
    "awaiting_allocation": true,
    "requires_lead_acceptance": false
  }
}
```

## POST /dependencies/{id}/status

`POST /api/v1/dependencies/2b5fbf39-132b-4885-bf5b-bbf1ed2cbca8/status`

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
    "dependency_id": "2b5fbf39-132b-4885-bf5b-bbf1ed2cbca8",
    "main_task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
    "dependency_team_id": "79845bff-853f-4550-97b9-8f911432ba79",
    "allocated_employee_id": null,
    "dependency_description": "Enable the invoice endpoint in X3",
    "status": "Acknowledged",
    "assigned_by": "5cbb0978-813e-4388-872b-274f6af66feb",
    "assigned_at": "2026-12-23T11:37:53.657Z",
    "due_date": "2026-12-26T00:00:00.000Z",
    "completed_at": null,
    "created_at": "2026-12-23T11:37:53.657Z",
    "updated_at": "2026-12-23T11:37:53.684Z",
    "reason": "Only the X3 team has access",
    "acknowledged_at": "2026-12-23T11:37:53.684Z",
    "acknowledged_by": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
    "main_task": {
      "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
      "task_number": "TSK-0000004",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "priority": "High",
      "due_date": "2026-12-22T00:00:00.000Z",
      "created_by": "5cbb0978-813e-4388-872b-274f6af66feb",
      "assigned_to": "5cbb0978-813e-4388-872b-274f6af66feb",
      "client": {
        "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "team": {
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
        "team_name": "Full Stack"
      }
    },
    "allocated_employee": null,
    "assigner": {
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "acknowledger": {
      "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
      "employee_name": "X3 Lead",
      "employee_code": "T0006",
      "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
    },
    "dependency_team": {
      "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
      "team_name": "X3",
      "team_lead_employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34"
    },
    "is_overdue": false,
    "awaiting_allocation": true
  }
}
```

## POST /dependencies/{id}/accept

`POST /api/v1/dependencies/2b5fbf39-132b-4885-bf5b-bbf1ed2cbca8/accept`

Request

```json
{
  "allocated_employee_id": "11615422-2156-471a-8a94-0865c1a145d9"
}
```

Response 200

```json
{
  "data": {
    "dependency_id": "2b5fbf39-132b-4885-bf5b-bbf1ed2cbca8",
    "main_task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
    "dependency_team_id": "79845bff-853f-4550-97b9-8f911432ba79",
    "allocated_employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
    "dependency_description": "Enable the invoice endpoint in X3",
    "status": "Acknowledged",
    "assigned_by": "5cbb0978-813e-4388-872b-274f6af66feb",
    "assigned_at": "2026-12-23T11:37:53.657Z",
    "due_date": "2026-12-26T00:00:00.000Z",
    "completed_at": null,
    "created_at": "2026-12-23T11:37:53.657Z",
    "updated_at": "2026-12-23T11:37:53.705Z",
    "reason": "Only the X3 team has access",
    "acknowledged_at": "2026-12-23T11:37:53.684Z",
    "acknowledged_by": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
    "main_task": {
      "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
      "task_number": "TSK-0000004",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "priority": "High",
      "due_date": "2026-12-22T00:00:00.000Z",
      "created_by": "5cbb0978-813e-4388-872b-274f6af66feb",
      "assigned_to": "5cbb0978-813e-4388-872b-274f6af66feb",
      "client": {
        "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "team": {
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
        "team_name": "Full Stack"
      }
    },
    "allocated_employee": {
      "employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
      "employee_name": "Paul",
      "employee_code": "T0008",
      "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
    },
    "assigner": {
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "acknowledger": {
      "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
      "employee_name": "X3 Lead",
      "employee_code": "T0006",
      "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
    },
    "dependency_team": {
      "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
      "team_name": "X3",
      "team_lead_employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34"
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
      "dependency_id": "2b5fbf39-132b-4885-bf5b-bbf1ed2cbca8",
      "main_task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
      "dependency_team_id": "79845bff-853f-4550-97b9-8f911432ba79",
      "allocated_employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
      "dependency_description": "Enable the invoice endpoint in X3",
      "status": "Acknowledged",
      "assigned_by": "5cbb0978-813e-4388-872b-274f6af66feb",
      "assigned_at": "2026-12-23T11:37:53.657Z",
      "due_date": "2026-12-26T00:00:00.000Z",
      "completed_at": null,
      "created_at": "2026-12-23T11:37:53.657Z",
      "updated_at": "2026-12-23T11:37:53.705Z",
      "reason": "Only the X3 team has access",
      "acknowledged_at": "2026-12-23T11:37:53.684Z",
      "acknowledged_by": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
      "main_task": {
        "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
        "task_number": "TSK-0000004",
        "task_title": "Coke invoice export",
        "status": "In_Progress",
        "priority": "High",
        "due_date": "2026-12-22T00:00:00.000Z",
        "created_by": "5cbb0978-813e-4388-872b-274f6af66feb",
        "assigned_to": "5cbb0978-813e-4388-872b-274f6af66feb",
        "client": {
          "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
          "client_code": "COKE",
          "client_name": "Coke"
        },
        "team": {
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
          "team_name": "Full Stack"
        }
      },
      "allocated_employee": {
        "employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
        "employee_name": "Paul",
        "employee_code": "T0008",
        "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
      },
      "assigner": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "acknowledger": {
        "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
      },
      "dependency_team": {
        "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
        "team_name": "X3",
        "team_lead_employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34"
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

`POST /api/v1/tasks/45e3aae8-fe71-47b5-9454-f332ff77da96/comments`

Request

```json
{
  "comment_text": "Can you check the VAT rounding?",
  "mentions": [
    "a1ab7350-51ae-434a-ac68-f90e426b91dc"
  ]
}
```

Response 201

```json
{
  "data": {
    "comment_id": "db31c63d-c51a-4e41-abc1-544aff0d333b",
    "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
    "parent_comment_id": null,
    "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
    "comment_text": "Can you check the VAT rounding?",
    "created_at": "2026-12-23T11:37:53.738Z",
    "edited_at": null,
    "deleted_at": null,
    "author": {
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "is_deleted": false,
    "is_edited": false,
    "mentions": [
      {
        "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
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

`GET /api/v1/tasks/45e3aae8-fe71-47b5-9454-f332ff77da96/comments`

Response 200

```json
{
  "data": [
    {
      "comment_id": "db31c63d-c51a-4e41-abc1-544aff0d333b",
      "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
      "parent_comment_id": null,
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "comment_text": "Can you check the VAT rounding?",
      "created_at": "2026-12-23T11:37:53.738Z",
      "edited_at": null,
      "deleted_at": null,
      "author": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "is_deleted": false,
      "is_edited": false,
      "mentions": [
        {
          "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
        }
      ],
      "permissions": {
        "can_edit": true,
        "can_delete": true
      },
      "replies": [
        {
          "comment_id": "b70f9ac9-180e-46dc-b93d-2b26cd31be51",
          "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
          "parent_comment_id": "db31c63d-c51a-4e41-abc1-544aff0d333b",
          "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
          "comment_text": "Looks right to me",
          "created_at": "2026-12-23T11:37:53.752Z",
          "edited_at": null,
          "deleted_at": null,
          "author": {
            "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
            "employee_name": "FS Lead",
            "employee_code": "T0005",
            "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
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

`GET /api/v1/tasks/45e3aae8-fe71-47b5-9454-f332ff77da96/mentionable?q=lead`

Response 200

```json
{
  "data": [
    {
      "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
      "employee_name": "FS Lead",
      "employee_code": "T0005",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
      "team": {
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
        "team_name": "Full Stack"
      }
    },
    {
      "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
      "employee_name": "X3 Lead",
      "employee_code": "T0006",
      "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
      "team": {
        "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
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

`POST /api/v1/tasks/fd5a9068-693f-48d0-841e-4f51dc8c1df7/claim`

Response 200

```json
{
  "data": {
    "task_id": "fd5a9068-693f-48d0-841e-4f51dc8c1df7",
    "task_number": "TSK-0000005",
    "client_id": null,
    "project_id": null,
    "task_title": "Update the user guide",
    "task_description": null,
    "task_category": "Other",
    "created_by": "2080d43f-0211-4bb7-9601-b860f31131b4",
    "assigned_to": "5cbb0978-813e-4388-872b-274f6af66feb",
    "assigned_by": "5cbb0978-813e-4388-872b-274f6af66feb",
    "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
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
    "created_at": "2026-12-23T11:37:53.502Z",
    "updated_at": "2026-12-23T11:37:53.840Z",
    "deleted_at": null,
    "reviewer_id": null,
    "planning": null,
    "client": null,
    "project": null,
    "team": {
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
      "team_name": "Full Stack"
    },
    "creator": {
      "employee_id": "2080d43f-0211-4bb7-9601-b860f31131b4",
      "employee_name": "Manager",
      "employee_code": "T0003",
      "team_id": null
    },
    "assignee": {
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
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
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "e9b1d359-c09a-4a64-ab5c-591372e113f5",
        "task_id": "fd5a9068-693f-48d0-841e-4f51dc8c1df7",
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
        "assigned_by": "5cbb0978-813e-4388-872b-274f6af66feb",
        "assigned_at": "2026-12-23T11:37:53.847Z",
        "unassigned_at": null,
        "assignment_note": "Claimed from the team queue",
        "employee": {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
        },
        "assigner": {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
        },
        "team": {
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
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
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
          "team_name": "Full Stack",
          "roles": [
            "owner"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "2080d43f-0211-4bb7-9601-b860f31131b4",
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

`POST /api/v1/tasks/fd5a9068-693f-48d0-841e-4f51dc8c1df7/transfer`

Request

```json
{
  "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
  "reason": "The guide is about X3 screens",
  "assigned_to": "11615422-2156-471a-8a94-0865c1a145d9"
}
```

Response 200

```json
{
  "data": {
    "task_id": "fd5a9068-693f-48d0-841e-4f51dc8c1df7",
    "task_number": "TSK-0000005",
    "client_id": null,
    "project_id": null,
    "task_title": "Update the user guide",
    "task_description": null,
    "task_category": "Other",
    "created_by": "2080d43f-0211-4bb7-9601-b860f31131b4",
    "assigned_to": "11615422-2156-471a-8a94-0865c1a145d9",
    "assigned_by": "2080d43f-0211-4bb7-9601-b860f31131b4",
    "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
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
    "created_at": "2026-12-23T11:37:53.502Z",
    "updated_at": "2026-12-23T11:37:53.877Z",
    "deleted_at": null,
    "reviewer_id": null,
    "planning": null,
    "client": null,
    "project": null,
    "team": {
      "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
      "team_name": "X3"
    },
    "creator": {
      "employee_id": "2080d43f-0211-4bb7-9601-b860f31131b4",
      "employee_name": "Manager",
      "employee_code": "T0003",
      "team_id": null
    },
    "assignee": {
      "employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
      "employee_name": "Paul",
      "employee_code": "T0008",
      "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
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
      "employee_id": "2080d43f-0211-4bb7-9601-b860f31131b4",
      "employee_name": "Manager",
      "employee_code": "T0003",
      "team_id": null
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "e8407e73-9fc4-4438-a49d-afe51d496b9c",
        "task_id": "fd5a9068-693f-48d0-841e-4f51dc8c1df7",
        "employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
        "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
        "assigned_by": "2080d43f-0211-4bb7-9601-b860f31131b4",
        "assigned_at": "2026-12-23T11:37:53.884Z",
        "unassigned_at": null,
        "assignment_note": "Transfer: The guide is about X3 screens",
        "employee": {
          "employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
        },
        "assigner": {
          "employee_id": "2080d43f-0211-4bb7-9601-b860f31131b4",
          "employee_name": "Manager",
          "employee_code": "T0003",
          "team_id": null
        },
        "team": {
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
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
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
          "team_name": "X3",
          "roles": [
            "owner"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "2080d43f-0211-4bb7-9601-b860f31131b4",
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

`GET /api/v1/tasks/fd5a9068-693f-48d0-841e-4f51dc8c1df7/transfers`

Response 200

```json
{
  "data": [
    {
      "transfer_id": "d402f733-834b-48ed-bd84-388be3da7265",
      "task_id": "fd5a9068-693f-48d0-841e-4f51dc8c1df7",
      "from_team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
      "to_team_id": "79845bff-853f-4550-97b9-8f911432ba79",
      "from_employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "to_employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
      "reason": "The guide is about X3 screens",
      "transferred_by": "2080d43f-0211-4bb7-9601-b860f31131b4",
      "transferred_at": "2026-12-23T11:37:53.886Z",
      "from_team": {
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
        "team_name": "Full Stack"
      },
      "to_team": {
        "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
        "team_name": "X3"
      },
      "from_employee": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "to_employee": {
        "employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
        "employee_name": "Paul",
        "employee_code": "T0008",
        "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
      },
      "transferrer": {
        "employee_id": "2080d43f-0211-4bb7-9601-b860f31131b4",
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
  "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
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
          "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
        },
        "title": "Reminder: daily update for 2026-12-23",
        "message": "Please close your day before 19:00\n\nYour daily update has not been submitted yet."
      },
      {
        "employee": {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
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
      "reminder_id": "86875b81-debd-4e71-b0df-175adb44e907",
      "reminder_type": "daily_update",
      "recipient_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
      "entity_type": "daily_submission",
      "entity_id": null,
      "reminder_date": "2026-12-23T00:00:00.000Z",
      "message": "Please close your day before 19:00\n\nYour daily update has not been submitted yet.",
      "sent_by": "bda9bb40-1d9f-4705-b399-8eac94fe8ae4",
      "sent_at": "2026-12-23T11:37:53.956Z",
      "recipient": {
        "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "sender": {
        "employee_id": "bda9bb40-1d9f-4705-b399-8eac94fe8ae4",
        "employee_name": "Sam",
        "employee_code": null,
        "team_id": null
      }
    },
    {
      "reminder_id": "96728d25-5a06-4fa8-9966-1c72a0e4da9b",
      "reminder_type": "daily_update",
      "recipient_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "entity_type": "daily_submission",
      "entity_id": null,
      "reminder_date": "2026-12-23T00:00:00.000Z",
      "message": "Please close your day before 19:00\n\nYou have logged work but not submitted your day yet.",
      "sent_by": "bda9bb40-1d9f-4705-b399-8eac94fe8ae4",
      "sent_at": "2026-12-23T11:37:53.956Z",
      "recipient": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "sender": {
        "employee_id": "bda9bb40-1d9f-4705-b399-8eac94fe8ae4",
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

`POST /api/v1/tasks/45e3aae8-fe71-47b5-9454-f332ff77da96/escalate`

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
    "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
    "task_number": "TSK-0000004",
    "notified": [
      {
        "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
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
  "employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
  "date_from": "2026-12-28",
  "date_to": "2026-12-30",
  "title": "Annual leave"
}
```

Response 201

```json
{
  "data": {
    "calendar_id": "485efd87-63aa-445c-abca-49b0139b2935",
    "entry_type": "Leave",
    "employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
    "date_from": "2026-12-28T00:00:00.000Z",
    "date_to": "2026-12-30T00:00:00.000Z",
    "title": "Annual leave",
    "created_by": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
    "created_at": "2026-12-23T11:37:53.998Z",
    "employee": {
      "employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
      "employee_name": "Paul",
      "employee_code": "T0008",
      "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
    },
    "creator": {
      "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
      "employee_name": "X3 Lead",
      "employee_code": "T0006",
      "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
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
      "calendar_id": "485efd87-63aa-445c-abca-49b0139b2935",
      "entry_type": "Leave",
      "employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
      "date_from": "2026-12-28T00:00:00.000Z",
      "date_to": "2026-12-30T00:00:00.000Z",
      "title": "Annual leave",
      "created_by": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
      "created_at": "2026-12-23T11:37:53.998Z",
      "employee": {
        "employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
        "employee_name": "Paul",
        "employee_code": "T0008",
        "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
      },
      "creator": {
        "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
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

`POST /api/v1/tasks/45e3aae8-fe71-47b5-9454-f332ff77da96/status`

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
    "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
    "task_number": "TSK-0000004",
    "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
    "project_id": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
    "task_title": "Coke invoice export",
    "task_description": "Invoices from X3 must reach the portal",
    "task_category": "Other",
    "created_by": "5cbb0978-813e-4388-872b-274f6af66feb",
    "assigned_to": "5cbb0978-813e-4388-872b-274f6af66feb",
    "assigned_by": "5cbb0978-813e-4388-872b-274f6af66feb",
    "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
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
    "created_at": "2026-12-23T11:37:53.464Z",
    "updated_at": "2026-12-23T11:37:54.014Z",
    "deleted_at": null,
    "reviewer_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
    "planning": {
      "estimated_hours": 16,
      "remaining_hours": 6,
      "expected_completion_date": null,
      "next_action": "Handle credit notes",
      "updated_at": "2026-12-23T11:37:53.560Z"
    },
    "client": {
      "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
      "client_code": "COKE",
      "client_name": "Coke"
    },
    "project": {
      "project_id": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
      "project_code": "COKE-ERP",
      "project_name": "Coke ERP"
    },
    "team": {
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
      "team_name": "Full Stack"
    },
    "creator": {
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "assignee": {
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "reviewer": {
      "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
      "employee_name": "FS Lead",
      "employee_code": "T0005",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "_count": {
      "task_dependencies": 1,
      "issues": 0,
      "task_attachments": 0,
      "task_updates": 5,
      "task_comments": 2
    },
    "assigner": {
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "1a056f51-a92a-4a4c-98aa-5ddf5d824d79",
        "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
        "assigned_by": "5cbb0978-813e-4388-872b-274f6af66feb",
        "assigned_at": "2026-12-23T11:37:53.468Z",
        "unassigned_at": null,
        "assignment_note": null,
        "employee": {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
        },
        "assigner": {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
        },
        "team": {
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
          "team_name": "Full Stack"
        }
      }
    ],
    "task_dependencies": [
      {
        "dependency_id": "2b5fbf39-132b-4885-bf5b-bbf1ed2cbca8",
        "main_task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
        "dependency_team_id": "79845bff-853f-4550-97b9-8f911432ba79",
        "allocated_employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
        "dependency_description": "Enable the invoice endpoint in X3",
        "status": "Acknowledged",
        "assigned_by": "5cbb0978-813e-4388-872b-274f6af66feb",
        "assigned_at": "2026-12-23T11:37:53.657Z",
        "due_date": "2026-12-26T00:00:00.000Z",
        "completed_at": null,
        "created_at": "2026-12-23T11:37:53.657Z",
        "updated_at": "2026-12-23T11:37:53.705Z",
        "reason": "Only the X3 team has access",
        "acknowledged_at": "2026-12-23T11:37:53.684Z",
        "acknowledged_by": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
        "allocated_employee": {
          "employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
        },
        "assigner": {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
        },
        "dependency_team": {
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
          "team_name": "X3",
          "team_lead_employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34"
        }
      }
    ],
    "issues": [],
    "task_attachments": [],
    "is_overdue": true,
    "completed_at": null,
    "overdue_days": 1,
    "latest_update": {
      "task_update_id": "a438ce04-c124-455e-8c52-7028e500ae13",
      "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
      "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
      "update_text": "Dependency on X3 allocated to Paul",
      "progress_percentage": null,
      "hours_spent": null,
      "update_source": "Manual",
      "created_at": "2026-12-23T11:37:53.716Z",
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
        "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
      }
    },
    "days_since_last_update": 0,
    "expected_completion_date": "2026-12-22T00:00:00.000Z",
    "recent_updates": [
      {
        "task_update_id": "a438ce04-c124-455e-8c52-7028e500ae13",
        "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
        "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
        "update_text": "Dependency on X3 allocated to Paul",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "created_at": "2026-12-23T11:37:53.716Z",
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
          "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
        }
      },
      {
        "task_update_id": "51f44dc0-776b-4858-8a09-a469f43de623",
        "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
        "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
        "update_text": "Dependency on X3: Assigned → Acknowledged",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "created_at": "2026-12-23T11:37:53.689Z",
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
          "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
        }
      }
    ],
    "participants": {
      "teams": [
        {
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
          "team_name": "Full Stack",
          "roles": [
            "owner"
          ]
        },
        {
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
          "team_name": "X3",
          "roles": [
            "dependency"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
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

`GET /api/v1/tasks/45e3aae8-fe71-47b5-9454-f332ff77da96`

Response 200

```json
{
  "data": {
    "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
    "task_number": "TSK-0000004",
    "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
    "project_id": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
    "task_title": "Coke invoice export",
    "task_description": "Invoices from X3 must reach the portal",
    "task_category": "Other",
    "created_by": "5cbb0978-813e-4388-872b-274f6af66feb",
    "assigned_to": "5cbb0978-813e-4388-872b-274f6af66feb",
    "assigned_by": "5cbb0978-813e-4388-872b-274f6af66feb",
    "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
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
    "created_at": "2026-12-23T11:37:53.464Z",
    "updated_at": "2026-12-23T11:37:54.014Z",
    "deleted_at": null,
    "reviewer_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
    "planning": {
      "estimated_hours": 16,
      "remaining_hours": 6,
      "expected_completion_date": null,
      "next_action": "Handle credit notes",
      "updated_at": "2026-12-23T11:37:53.560Z"
    },
    "client": {
      "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
      "client_code": "COKE",
      "client_name": "Coke"
    },
    "project": {
      "project_id": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
      "project_code": "COKE-ERP",
      "project_name": "Coke ERP"
    },
    "team": {
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
      "team_name": "Full Stack"
    },
    "creator": {
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "assignee": {
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "reviewer": {
      "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
      "employee_name": "FS Lead",
      "employee_code": "T0005",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "_count": {
      "task_dependencies": 1,
      "issues": 0,
      "task_attachments": 0,
      "task_updates": 5,
      "task_comments": 2
    },
    "assigner": {
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "1a056f51-a92a-4a4c-98aa-5ddf5d824d79",
        "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
        "assigned_by": "5cbb0978-813e-4388-872b-274f6af66feb",
        "assigned_at": "2026-12-23T11:37:53.468Z",
        "unassigned_at": null,
        "assignment_note": null,
        "employee": {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
        },
        "assigner": {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
        },
        "team": {
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
          "team_name": "Full Stack"
        }
      }
    ],
    "task_dependencies": [
      {
        "dependency_id": "2b5fbf39-132b-4885-bf5b-bbf1ed2cbca8",
        "main_task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
        "dependency_team_id": "79845bff-853f-4550-97b9-8f911432ba79",
        "allocated_employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
        "dependency_description": "Enable the invoice endpoint in X3",
        "status": "Acknowledged",
        "assigned_by": "5cbb0978-813e-4388-872b-274f6af66feb",
        "assigned_at": "2026-12-23T11:37:53.657Z",
        "due_date": "2026-12-26T00:00:00.000Z",
        "completed_at": null,
        "created_at": "2026-12-23T11:37:53.657Z",
        "updated_at": "2026-12-23T11:37:53.705Z",
        "reason": "Only the X3 team has access",
        "acknowledged_at": "2026-12-23T11:37:53.684Z",
        "acknowledged_by": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
        "allocated_employee": {
          "employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
        },
        "assigner": {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
        },
        "dependency_team": {
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
          "team_name": "X3",
          "team_lead_employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34"
        }
      }
    ],
    "issues": [],
    "task_attachments": [],
    "is_overdue": true,
    "completed_at": null,
    "overdue_days": 1,
    "latest_update": {
      "task_update_id": "a438ce04-c124-455e-8c52-7028e500ae13",
      "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
      "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
      "update_text": "Dependency on X3 allocated to Paul",
      "progress_percentage": null,
      "hours_spent": null,
      "update_source": "Manual",
      "created_at": "2026-12-23T11:37:53.716Z",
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
        "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
      }
    },
    "days_since_last_update": 0,
    "expected_completion_date": "2026-12-22T00:00:00.000Z",
    "recent_updates": [
      {
        "task_update_id": "a438ce04-c124-455e-8c52-7028e500ae13",
        "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
        "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
        "update_text": "Dependency on X3 allocated to Paul",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "created_at": "2026-12-23T11:37:53.716Z",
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
          "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
        }
      },
      {
        "task_update_id": "51f44dc0-776b-4858-8a09-a469f43de623",
        "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
        "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
        "update_text": "Dependency on X3: Assigned → Acknowledged",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "created_at": "2026-12-23T11:37:53.689Z",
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
          "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
        }
      }
    ],
    "participants": {
      "teams": [
        {
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
          "team_name": "Full Stack",
          "roles": [
            "owner"
          ]
        },
        {
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
          "team_name": "X3",
          "roles": [
            "dependency"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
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
      "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
      "task_number": "TSK-0000004",
      "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
      "project_id": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
      "task_title": "Coke invoice export",
      "task_description": "Invoices from X3 must reach the portal",
      "task_category": "Other",
      "created_by": "5cbb0978-813e-4388-872b-274f6af66feb",
      "assigned_to": "5cbb0978-813e-4388-872b-274f6af66feb",
      "assigned_by": "5cbb0978-813e-4388-872b-274f6af66feb",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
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
      "created_at": "2026-12-23T11:37:53.464Z",
      "updated_at": "2026-12-23T11:37:54.014Z",
      "deleted_at": null,
      "reviewer_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
      "planning": {
        "estimated_hours": 16,
        "remaining_hours": 6,
        "expected_completion_date": null,
        "next_action": "Handle credit notes",
        "updated_at": "2026-12-23T11:37:53.560Z"
      },
      "client": {
        "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "project": {
        "project_id": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
        "project_code": "COKE-ERP",
        "project_name": "Coke ERP"
      },
      "team": {
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
        "team_name": "Full Stack"
      },
      "creator": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "assignee": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "reviewer": {
        "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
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
        "task_update_id": "a438ce04-c124-455e-8c52-7028e500ae13",
        "update_text": "Dependency on X3 allocated to Paul",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "work_date": "2026-12-23T00:00:00.000Z",
        "created_at": "2026-12-23T11:37:53.716Z",
        "employee": {
          "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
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

`GET /api/v1/tasks/45e3aae8-fe71-47b5-9454-f332ff77da96/timeline?order=asc`

Response 200

```json
{
  "data": [
    {
      "id": "d2f18db7-2078-4521-976a-1a2be4ba3e70",
      "type": "created",
      "event": "task_created",
      "at": "2026-12-23T11:37:53.460Z",
      "actor": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "title": "John created the task",
      "text": null,
      "data": {
        "from_status": null,
        "to_status": "Assigned"
      }
    },
    {
      "id": "1a056f51-a92a-4a4c-98aa-5ddf5d824d79",
      "type": "assignment",
      "event": "assigned",
      "at": "2026-12-23T11:37:53.468Z",
      "actor": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "title": "John took the task",
      "text": null,
      "data": {
        "employee": {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
        }
      }
    },
    {
      "id": "dfbabbde-1687-4b6e-b12d-9f7c7d63e3a4",
      "type": "status",
      "event": "status_changed",
      "at": "2026-12-23T11:37:53.525Z",
      "actor": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "title": "John moved the task from Assigned to In Progress",
      "text": "Progress update",
      "data": {
        "from_status": "Assigned",
        "to_status": "In_Progress"
      }
    },
    {
      "id": "601613d0-b9cb-47d7-8b66-7583b1fa80a5",
      "type": "work_log",
      "event": "work_logged",
      "at": "2026-12-23T11:37:53.537Z",
      "actor": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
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
      "id": "4d82a9ca-004b-4e82-a1b2-978524dde8d1",
      "type": "work_log",
      "event": "work_logged",
      "at": "2026-12-23T11:37:53.566Z",
      "actor": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "title": "John logged work (2.5 h)",
      "text": "Tested with 20 invoices",
      "data": {
        "work_date": "2026-12-23",
        "hours_spent": 2.5,
        "progress_percentage": 60,
        "blockers": null,
        "next_action": "Handle credit notes",
        "corrected_at": "2026-12-23T11:37:53.589Z",
        "source": "Manual"
      }
    },
    {
      "id": "2b5fbf39-132b-4885-bf5b-bbf1ed2cbca8",
      "type": "dependency",
      "event": "dependency_raised",
      "at": "2026-12-23T11:37:53.657Z",
      "actor": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "title": "John asked X3 for help",
      "text": "Enable the invoice endpoint in X3\nReason: Only the X3 team has access",
      "data": {
        "dependency_id": "2b5fbf39-132b-4885-bf5b-bbf1ed2cbca8",
        "team": {
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
          "team_name": "X3"
        },
        "allocated_employee": {
          "employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
        },
        "status": "Acknowledged"
      }
    },
    {
      "id": "8422c34a-d915-4edd-96dd-08fe60bc232a",
      "type": "dependency",
      "event": "dependency_status_changed",
      "at": "2026-12-23T11:37:53.694Z",
      "actor": {
        "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
      },
      "title": "X3 Lead moved the X3 dependency to Acknowledged",
      "text": null,
      "data": {
        "dependency_id": "2b5fbf39-132b-4885-bf5b-bbf1ed2cbca8",
        "team": {
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
          "team_name": "X3"
        },
        "allocated_employee": {
          "employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
        },
        "status": "Acknowledged",
        "from_status": "Assigned",
        "to_status": "Acknowledged"
      }
    },
    {
      "id": "75ccd3a5-e859-48c4-996e-d9883ed438e7",
      "type": "dependency",
      "event": "dependency_changed",
      "at": "2026-12-23T11:37:53.717Z",
      "actor": {
        "employee_id": "8fd189c8-5870-4e95-b145-2a6fdde6de34",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
      },
      "title": "X3 Lead accepted and assigned the dependency on X3",
      "text": null,
      "data": {
        "dependency_id": "2b5fbf39-132b-4885-bf5b-bbf1ed2cbca8",
        "team": {
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
          "team_name": "X3"
        },
        "allocated_employee": {
          "employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "79845bff-853f-4550-97b9-8f911432ba79"
        },
        "status": "Acknowledged"
      }
    },
    {
      "id": "db31c63d-c51a-4e41-abc1-544aff0d333b",
      "type": "comment",
      "event": "commented",
      "at": "2026-12-23T11:37:53.738Z",
      "actor": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "title": "John commented",
      "text": "Can you check the VAT rounding?",
      "data": {
        "parent_comment_id": null,
        "mentions": [
          {
            "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
            "employee_name": "FS Lead",
            "employee_code": "T0005",
            "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
          }
        ],
        "edited_at": null
      }
    },
    {
      "id": "b70f9ac9-180e-46dc-b93d-2b26cd31be51",
      "type": "comment",
      "event": "replied",
      "at": "2026-12-23T11:37:53.752Z",
      "actor": {
        "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      "title": "FS Lead replied",
      "text": "Looks right to me",
      "data": {
        "parent_comment_id": "db31c63d-c51a-4e41-abc1-544aff0d333b",
        "mentions": [],
        "edited_at": null
      }
    },
    {
      "id": "16b8e0c7-112e-4a72-b9ab-f23ba15db652",
      "at": "2026-12-23T11:37:53.988Z",
      "actor": {
        "employee_id": "bda9bb40-1d9f-4705-b399-8eac94fe8ae4",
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
      "id": "85a1d0c5-d534-4314-9c1b-9e45a371dd56",
      "type": "verification",
      "event": "sent_for_verification",
      "at": "2026-12-23T11:37:54.014Z",
      "actor": {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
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
        "user:daily_reporting",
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
        "user:daily_reporting",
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
      "889eba98-788b-4a9e-bbc4-aee87e39240b"
    ],
    "viewable_team_ids": [
      "889eba98-788b-4a9e-bbc4-aee87e39240b"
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
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
    },
    "status": "Late",
    "submission": {
      "submission_id": "74ba6699-b798-4162-a4cc-27bc7c1f66b6",
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "submission_date": "2026-12-22T00:00:00.000Z",
      "completed_work": "Export mapping finished",
      "work_in_progress": null,
      "new_tasks": null,
      "blockers": null,
      "dependencies": null,
      "plan_for_tomorrow": "Test with real invoices",
      "submitted_at": "2026-12-23T11:37:53.529Z",
      "updated_at": "2026-12-23T11:37:53.529Z",
      "first_submitted_at": "2026-12-23T11:37:53.529Z"
    },
    "entries": [
      {
        "task_update_id": "601613d0-b9cb-47d7-8b66-7583b1fa80a5",
        "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "update_text": "Mapping of invoice header and lines",
        "progress_percentage": 40,
        "hours_spent": 5,
        "update_source": "Manual",
        "created_at": "2026-12-23T11:37:53.537Z",
        "work_date": "2026-12-22T00:00:00.000Z",
        "entry_type": "WorkLog",
        "blockers": "VPN is slow",
        "next_action": "Test import",
        "submission_id": "74ba6699-b798-4162-a4cc-27bc7c1f66b6",
        "client_entry_id": null,
        "updated_at": null,
        "updated_by": null,
        "deleted_at": null,
        "deleted_by": null,
        "employee": {
          "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
        },
        "corrector": null,
        "task": {
          "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
          "task_number": "TSK-0000004",
          "task_title": "Coke invoice export",
          "status": "Ready_for_Testing",
          "client": {
            "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
            "client_code": "COKE",
            "client_name": "Coke"
          },
          "project": {
            "project_id": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
            "project_code": "COKE-ERP",
            "project_name": "Coke ERP"
          },
          "team": {
            "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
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
      "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
      "employee_name": "FS Lead",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
      "team_name": "Full Stack",
      "status": "Pending",
      "submission_id": null,
      "submitted_at": null,
      "daily_reporting_required": true,
      "hours_logged": 0,
      "entry_count": 0,
      "tasks_worked": 0
    },
    {
      "date": "2026-12-23",
      "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
      "employee_name": "John",
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
      "team_name": "Full Stack",
      "status": "InProgress",
      "submission_id": null,
      "submitted_at": null,
      "daily_reporting_required": true,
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
    "missing_count": 0,
    "pending_count": 2,
    "employees": [
      {
        "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
        "email": "fs.lead@tema-systems.com",
        "team": {
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
          "team_name": "Full Stack"
        },
        "status": "Pending"
      },
      {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
        "email": "john@tema-systems.com",
        "team": {
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
          "team_name": "Full Stack"
        },
        "status": "InProgress"
      }
    ],
    "on_leave": [],
    "exempt": [],
    "not_required": []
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
        "submission_id": "74ba6699-b798-4162-a4cc-27bc7c1f66b6",
        "submission_date": "2026-12-22T00:00:00.000Z",
        "submitted_at": "2026-12-23T11:37:53.529Z",
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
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
        "next_planned_activities": "Test with real invoices\nTSK-0000004: Handle credit notes",
        "blocked_tasks": [],
        "open_tasks_outlook": [
          {
            "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
            "task_number": "TSK-0000004",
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
        "overdue": 1,
        "drilldown": {
          "tasks": "/reports/task-ageing?min_age_days=0&max_age_days=7"
        }
      },
      {
        "bucket": "8-14",
        "from_days": 8,
        "to_days": 14,
        "tasks": 0,
        "overdue": 0,
        "drilldown": {
          "tasks": "/reports/task-ageing?min_age_days=8&max_age_days=14"
        }
      },
      {
        "bucket": "15-30",
        "from_days": 15,
        "to_days": 30,
        "tasks": 0,
        "overdue": 0,
        "drilldown": {
          "tasks": "/reports/task-ageing?min_age_days=15&max_age_days=30"
        }
      },
      {
        "bucket": "31-60",
        "from_days": 31,
        "to_days": 60,
        "tasks": 0,
        "overdue": 0,
        "drilldown": {
          "tasks": "/reports/task-ageing?min_age_days=31&max_age_days=60"
        }
      },
      {
        "bucket": "61+",
        "from_days": 61,
        "to_days": null,
        "tasks": 0,
        "overdue": 0,
        "drilldown": {
          "tasks": "/reports/task-ageing?min_age_days=61"
        }
      }
    ],
    "rows": [
      {
        "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
        "task_number": "TSK-0000004",
        "task_title": "Coke invoice export",
        "status": "Ready_for_Testing",
        "priority": "High",
        "client_name": "Coke",
        "project_name": "Coke ERP",
        "team_name": "Full Stack",
        "assigned_to": "5cbb0978-813e-4388-872b-274f6af66feb",
        "assignee_name": "John",
        "created_at": "2026-12-23T11:37:53.464Z",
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
    "drilldown": {
      "task": "/reports/blockers?kind=task",
      "dependency": "/reports/blockers?kind=dependency",
      "issue": "/reports/blockers?kind=issue"
    },
    "rows": [
      {
        "kind": "dependency",
        "id": "2b5fbf39-132b-4885-bf5b-bbf1ed2cbca8",
        "task_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
        "description": "Enable the invoice endpoint in X3",
        "waiting_on_team": "X3",
        "waiting_on_employee": "Paul",
        "status": "Acknowledged",
        "due_date": "2026-12-26T00:00:00.000Z",
        "since": "2026-12-23T11:37:53.657Z",
        "client_id": "271d537d-a2e5-49a2-99cd-bde548a597c5",
        "task_number": "TSK-0000004",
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
      "pending_today": 2,
      "on_leave": 0,
      "exempt": 0,
      "compliance_percent": 100
    },
    "rows": [
      {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
        "team_name": "Full Stack",
        "expected_days": 1,
        "submitted": 0,
        "late": 1,
        "missing": 0,
        "pending_today": 1,
        "on_leave": 0,
        "holidays": 0,
        "exempt": 0,
        "hours_logged": 7.5,
        "last_submission_date": "2026-12-22",
        "compliance_percent": 100,
        "on_time_percent": 0,
        "drilldown": {
          "submitted": "/submissions/status?employee_id=5cbb0978-813e-4388-872b-274f6af66feb&from=2026-12-22&to=2026-12-23&status=Submitted",
          "late": "/submissions/status?employee_id=5cbb0978-813e-4388-872b-274f6af66feb&from=2026-12-22&to=2026-12-23&status=Late",
          "missing": "/submissions/status?employee_id=5cbb0978-813e-4388-872b-274f6af66feb&from=2026-12-22&to=2026-12-23&status=Missing",
          "pending_today": "/submissions/status?employee_id=5cbb0978-813e-4388-872b-274f6af66feb&from=2026-12-22&to=2026-12-23&status=InProgress%2CPending",
          "on_leave": "/submissions/status?employee_id=5cbb0978-813e-4388-872b-274f6af66feb&from=2026-12-22&to=2026-12-23&status=OnLeave",
          "holidays": "/submissions/status?employee_id=5cbb0978-813e-4388-872b-274f6af66feb&from=2026-12-22&to=2026-12-23&status=Holiday",
          "exempt": "/submissions/status?employee_id=5cbb0978-813e-4388-872b-274f6af66feb&from=2026-12-22&to=2026-12-23&status=Exempt"
        }
      },
      {
        "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
        "employee_name": "FS Lead",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
        "team_name": "Full Stack",
        "expected_days": 0,
        "submitted": 0,
        "late": 0,
        "missing": 0,
        "pending_today": 1,
        "on_leave": 0,
        "holidays": 0,
        "exempt": 0,
        "hours_logged": 0,
        "last_submission_date": null,
        "compliance_percent": null,
        "on_time_percent": null,
        "drilldown": {
          "submitted": "/submissions/status?employee_id=a1ab7350-51ae-434a-ac68-f90e426b91dc&from=2026-12-22&to=2026-12-23&status=Submitted",
          "late": "/submissions/status?employee_id=a1ab7350-51ae-434a-ac68-f90e426b91dc&from=2026-12-22&to=2026-12-23&status=Late",
          "missing": "/submissions/status?employee_id=a1ab7350-51ae-434a-ac68-f90e426b91dc&from=2026-12-22&to=2026-12-23&status=Missing",
          "pending_today": "/submissions/status?employee_id=a1ab7350-51ae-434a-ac68-f90e426b91dc&from=2026-12-22&to=2026-12-23&status=InProgress%2CPending",
          "on_leave": "/submissions/status?employee_id=a1ab7350-51ae-434a-ac68-f90e426b91dc&from=2026-12-22&to=2026-12-23&status=OnLeave",
          "holidays": "/submissions/status?employee_id=a1ab7350-51ae-434a-ac68-f90e426b91dc&from=2026-12-22&to=2026-12-23&status=Holiday",
          "exempt": "/submissions/status?employee_id=a1ab7350-51ae-434a-ac68-f90e426b91dc&from=2026-12-22&to=2026-12-23&status=Exempt"
        }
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
      "hours_in_period": 7.5,
      "remaining_hours": 6,
      "forecast_variance_hours": -2.5
    },
    "rows": [
      {
        "key": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
        "label": "Coke ERP",
        "tasks": 1,
        "tasks_without_estimate": 0,
        "estimated_hours": 16,
        "actual_hours": 7.5,
        "hours_in_period": 7.5,
        "remaining_hours": 6,
        "forecast_variance_hours": -2.5,
        "drilldown": {
          "tasks": "/tasks?view=reporting&project_id=736fcab5-d5fa-4342-b4a9-8a373f81a908&bucket=all",
          "tasks_without_estimate": "/tasks?view=reporting&project_id=736fcab5-d5fa-4342-b4a9-8a373f81a908&bucket=all&no_estimate=true"
        }
      }
    ]
  }
}
```

## GET /reports/tasks

`GET /api/v1/reports/tasks?group_by=project&from=2026-11-23&to=2026-12-23&sort=open&order=desc&page=1&pageSize=20`

Response 200

```json
{
  "data": {
    "from": "2026-11-23T00:00:00.000Z",
    "to": "2026-12-23T23:59:59.999Z",
    "group_by": "project",
    "totals": {
      "created": 2,
      "completed": 0,
      "open": 2,
      "blocked": 0,
      "overdue": 1,
      "completed_on_time": 0,
      "drilldown": {
        "created": "/tasks?created_to=2026-12-23&created_from=2026-11-23",
        "completed": "/tasks?created_to=2026-12-23&completed_from=2026-11-23&completed_to=2026-12-23",
        "open": "/tasks?created_to=2026-12-23&bucket=open",
        "blocked": "/tasks?created_to=2026-12-23&bucket=open_blocked",
        "overdue": "/tasks?created_to=2026-12-23&bucket=overdue"
      }
    },
    "rows": [
      {
        "key": "736fcab5-d5fa-4342-b4a9-8a373f81a908",
        "label": "Coke ERP",
        "created": 1,
        "completed": 0,
        "open": 1,
        "blocked": 0,
        "overdue": 1,
        "completed_on_time": 0,
        "avg_cycle_days": null,
        "drilldown": {
          "created": "/tasks?project_id=736fcab5-d5fa-4342-b4a9-8a373f81a908&created_to=2026-12-23&created_from=2026-11-23",
          "completed": "/tasks?project_id=736fcab5-d5fa-4342-b4a9-8a373f81a908&created_to=2026-12-23&completed_from=2026-11-23&completed_to=2026-12-23",
          "open": "/tasks?project_id=736fcab5-d5fa-4342-b4a9-8a373f81a908&created_to=2026-12-23&bucket=open",
          "blocked": "/tasks?project_id=736fcab5-d5fa-4342-b4a9-8a373f81a908&created_to=2026-12-23&bucket=open_blocked",
          "overdue": "/tasks?project_id=736fcab5-d5fa-4342-b4a9-8a373f81a908&created_to=2026-12-23&bucket=overdue"
        }
      },
      {
        "key": null,
        "label": "No project",
        "created": 1,
        "completed": 0,
        "open": 1,
        "blocked": 0,
        "overdue": 0,
        "completed_on_time": 0,
        "avg_cycle_days": null,
        "drilldown": {
          "created": "/tasks?no_project=true&created_to=2026-12-23&created_from=2026-11-23",
          "completed": "/tasks?no_project=true&created_to=2026-12-23&completed_from=2026-11-23&completed_to=2026-12-23",
          "open": "/tasks?no_project=true&created_to=2026-12-23&bucket=open",
          "blocked": "/tasks?no_project=true&created_to=2026-12-23&bucket=open_blocked",
          "overdue": "/tasks?no_project=true&created_to=2026-12-23&bucket=overdue"
        }
      }
    ]
  },
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 2,
    "totalPages": 1
  }
}
```

## GET /reports/dependencies

`GET /api/v1/reports/dependencies?department_id=1b25100a-8d6e-4215-89eb-640eef7b83cb&sort=open&order=desc&page=1&pageSize=20`

Response 200

```json
{
  "data": {
    "from": "2026-11-23T00:00:00.000Z",
    "to": "2026-12-23T23:59:59.999Z",
    "totals": {
      "received": 1,
      "completed": 0,
      "open": 1,
      "blocked": 0,
      "awaiting_allocation": 0,
      "overdue": 0,
      "drilldown": {
        "received": "/dependencies?scope=team&department_id=1b25100a-8d6e-4215-89eb-640eef7b83cb&created_from=2026-11-23&created_to=2026-12-23",
        "completed": "/dependencies?scope=team&department_id=1b25100a-8d6e-4215-89eb-640eef7b83cb&status=Completed&created_from=2026-11-23&created_to=2026-12-23",
        "open": "/dependencies?scope=team&department_id=1b25100a-8d6e-4215-89eb-640eef7b83cb&created_from=2026-11-23&created_to=2026-12-23&open=true",
        "blocked": "/dependencies?scope=team&department_id=1b25100a-8d6e-4215-89eb-640eef7b83cb&status=Blocked&created_from=2026-11-23&created_to=2026-12-23",
        "awaiting_allocation": "/dependencies?scope=team&department_id=1b25100a-8d6e-4215-89eb-640eef7b83cb&created_from=2026-11-23&created_to=2026-12-23&awaiting_allocation=true",
        "overdue": "/dependencies?scope=team&department_id=1b25100a-8d6e-4215-89eb-640eef7b83cb&created_from=2026-11-23&created_to=2026-12-23&overdue=true"
      }
    },
    "rows": [
      {
        "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
        "team": "X3",
        "received": 1,
        "completed": 0,
        "open": 1,
        "blocked": 0,
        "awaiting_allocation": 0,
        "overdue": 0,
        "avg_hours_to_complete": null,
        "drilldown": {
          "received": "/dependencies?scope=team&team_id=79845bff-853f-4550-97b9-8f911432ba79&department_id=1b25100a-8d6e-4215-89eb-640eef7b83cb&created_from=2026-11-23&created_to=2026-12-23",
          "completed": "/dependencies?scope=team&team_id=79845bff-853f-4550-97b9-8f911432ba79&department_id=1b25100a-8d6e-4215-89eb-640eef7b83cb&status=Completed&created_from=2026-11-23&created_to=2026-12-23",
          "open": "/dependencies?scope=team&team_id=79845bff-853f-4550-97b9-8f911432ba79&department_id=1b25100a-8d6e-4215-89eb-640eef7b83cb&created_from=2026-11-23&created_to=2026-12-23&open=true",
          "blocked": "/dependencies?scope=team&team_id=79845bff-853f-4550-97b9-8f911432ba79&department_id=1b25100a-8d6e-4215-89eb-640eef7b83cb&status=Blocked&created_from=2026-11-23&created_to=2026-12-23",
          "awaiting_allocation": "/dependencies?scope=team&team_id=79845bff-853f-4550-97b9-8f911432ba79&department_id=1b25100a-8d6e-4215-89eb-640eef7b83cb&created_from=2026-11-23&created_to=2026-12-23&awaiting_allocation=true",
          "overdue": "/dependencies?scope=team&team_id=79845bff-853f-4550-97b9-8f911432ba79&department_id=1b25100a-8d6e-4215-89eb-640eef7b83cb&created_from=2026-11-23&created_to=2026-12-23&overdue=true"
        }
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
        "items": [],
        "drilldown": {
          "count": "/reports/data-quality/teams_without_department"
        }
      },
      {
        "key": "teams_without_lead",
        "label": "Active teams without a Team Lead (nobody is told about transfers and dependencies)",
        "count": 1,
        "items": [
          {
            "id": "87f99c66-608a-4786-bc87-7151c72932d9",
            "name": "QA"
          }
        ],
        "drilldown": {
          "count": "/reports/data-quality/teams_without_lead"
        }
      }
    ]
  }
}
```

## GET /reports/data-quality/{key}

`GET /api/v1/reports/data-quality/open_tasks_without_estimate?page=1&pageSize=20`

Response 200

```json
{
  "data": {
    "key": "open_tasks_without_estimate",
    "rows": [
      {
        "id": "fd5a9068-693f-48d0-841e-4f51dc8c1df7",
        "name": "TSK-0000005 Update the user guide"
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

## GET /notifications

`GET /api/v1/notifications?pageSize=3`

Response 200

```json
{
  "data": [
    {
      "notification_id": "4c68602d-6bd2-4765-a0a5-ff2c57b998c8",
      "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
      "title": "TSK-0000004 is ready for your verification",
      "message": "John: Please verify with the June invoices",
      "related_entity_type": "task",
      "related_entity_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
      "status": "Unread",
      "created_at": "2026-12-23T11:37:54.025Z",
      "read_at": null
    },
    {
      "notification_id": "c0dd82dc-d482-4569-ba97-87a279466d52",
      "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
      "title": "TSK-0000004 escalated by Sam",
      "message": "\"Coke invoice export\": The client is waiting for this export",
      "related_entity_type": "task",
      "related_entity_id": "45e3aae8-fe71-47b5-9454-f332ff77da96",
      "status": "Unread",
      "created_at": "2026-12-23T11:37:53.987Z",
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
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
        "team_name": "Full Stack",
        "total_tasks": 1,
        "completed_tasks": 0,
        "in_progress_tasks": 0,
        "blocked_tasks": 0,
        "overdue_tasks": 1,
        "open_tasks": 1,
        "pending_verification_tasks": 1,
        "task_filter": {
          "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
        },
        "drilldown": {
          "total_tasks": "/tasks?team_id=889eba98-788b-4a9e-bbc4-aee87e39240b&bucket=all",
          "open_tasks": "/tasks?team_id=889eba98-788b-4a9e-bbc4-aee87e39240b&bucket=open",
          "completed_tasks": "/tasks?team_id=889eba98-788b-4a9e-bbc4-aee87e39240b&bucket=completed",
          "in_progress_tasks": "/tasks?team_id=889eba98-788b-4a9e-bbc4-aee87e39240b&bucket=in_progress",
          "blocked_tasks": "/tasks?team_id=889eba98-788b-4a9e-bbc4-aee87e39240b&bucket=blocked",
          "overdue_tasks": "/tasks?team_id=889eba98-788b-4a9e-bbc4-aee87e39240b&bucket=overdue",
          "pending_verification_tasks": "/tasks?team_id=889eba98-788b-4a9e-bbc4-aee87e39240b&bucket=pending_verification"
        }
      }
    ],
    "employees": [
      {
        "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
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
          "assigned_to": "a1ab7350-51ae-434a-ac68-f90e426b91dc"
        },
        "drilldown": {
          "total_tasks": "/tasks?assigned_to=a1ab7350-51ae-434a-ac68-f90e426b91dc&bucket=all",
          "open_tasks": "/tasks?assigned_to=a1ab7350-51ae-434a-ac68-f90e426b91dc&bucket=open",
          "completed_tasks": "/tasks?assigned_to=a1ab7350-51ae-434a-ac68-f90e426b91dc&bucket=completed",
          "in_progress_tasks": "/tasks?assigned_to=a1ab7350-51ae-434a-ac68-f90e426b91dc&bucket=in_progress",
          "blocked_tasks": "/tasks?assigned_to=a1ab7350-51ae-434a-ac68-f90e426b91dc&bucket=blocked",
          "overdue_tasks": "/tasks?assigned_to=a1ab7350-51ae-434a-ac68-f90e426b91dc&bucket=overdue"
        }
      },
      {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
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
          "assigned_to": "5cbb0978-813e-4388-872b-274f6af66feb"
        },
        "drilldown": {
          "total_tasks": "/tasks?assigned_to=5cbb0978-813e-4388-872b-274f6af66feb&bucket=all",
          "open_tasks": "/tasks?assigned_to=5cbb0978-813e-4388-872b-274f6af66feb&bucket=open",
          "completed_tasks": "/tasks?assigned_to=5cbb0978-813e-4388-872b-274f6af66feb&bucket=completed",
          "in_progress_tasks": "/tasks?assigned_to=5cbb0978-813e-4388-872b-274f6af66feb&bucket=in_progress",
          "blocked_tasks": "/tasks?assigned_to=5cbb0978-813e-4388-872b-274f6af66feb&bucket=blocked",
          "overdue_tasks": "/tasks?assigned_to=5cbb0978-813e-4388-872b-274f6af66feb&bucket=overdue"
        }
      }
    ],
    "dependencies_received": {
      "by_status": {},
      "awaiting_allocation": 0,
      "overdue": 0,
      "drilldown": {
        "open": "/dependencies?scope=team&open=true",
        "awaiting_allocation": "/dependencies?scope=team&awaiting_allocation=true",
        "overdue": "/dependencies?scope=team&overdue=true"
      }
    },
    "missing_daily_submission_today": [
      {
        "employee_id": "a1ab7350-51ae-434a-ac68-f90e426b91dc",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      },
      {
        "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b"
      }
    ],
    "daily_submissions_today": {
      "date": "2026-12-23",
      "expected": 2,
      "submitted": 0,
      "pending": 2,
      "missing": 0,
      "on_leave": 0,
      "exempt": 0,
      "non_working": 0,
      "not_required": 0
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
    "setting_id": "f2e0ec3c-17e5-463e-888d-a5333dcba3d7",
    "setting_key": "calendar.weeklyOffDays",
    "setting_value": [
      0,
      6
    ],
    "description": "Weekly non-working days (0 = Sunday … 6 = Saturday)",
    "is_secret": false,
    "updated_by": "3feed565-c5fe-41cb-bd09-0073ec6d3076",
    "created_at": "2026-12-23T11:37:53.430Z",
    "updated_at": "2026-12-23T11:37:54.255Z"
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

`PUT /api/v1/employees/5cbb0978-813e-4388-872b-274f6af66feb/roles`

Request

```json
{
  "role_ids": [
    "10017a07-2be3-4d48-95d8-6ba90dbdca76",
    "4e89c299-05ab-4a6b-9c6b-f7d10a57a258"
  ],
  "primary_role_id": "10017a07-2be3-4d48-95d8-6ba90dbdca76"
}
```

Response 200

```json
{
  "data": {
    "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
    "employee_code": "T0007",
    "employee_name": "John",
    "email": "john@tema-systems.com",
    "department_id": "7f826d72-7e93-498b-8de7-73ee416c930c",
    "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
    "reporting_manager_id": null,
    "account_status": "Active",
    "daily_reporting_required": true,
    "created_at": "2026-12-23T11:37:53.296Z",
    "department": {
      "department_id": "7f826d72-7e93-498b-8de7-73ee416c930c",
      "department_name": "Engineering"
    },
    "team": {
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
      "team_name": "Full Stack"
    },
    "reporting_manager": null,
    "employee_roles": [
      {
        "is_primary": true,
        "role": {
          "role_id": "10017a07-2be3-4d48-95d8-6ba90dbdca76",
          "role_name": "Employee"
        }
      },
      {
        "is_primary": false,
        "role": {
          "role_id": "4e89c299-05ab-4a6b-9c6b-f7d10a57a258",
          "role_name": "Scrum Master"
        }
      }
    ],
    "deleted_at": null,
    "teams_led": [],
    "api_role": "SCRUM_MASTER",
    "roles": [
      {
        "role_id": "10017a07-2be3-4d48-95d8-6ba90dbdca76",
        "role_name": "Employee",
        "api_role": "EMPLOYEE",
        "is_primary": true
      },
      {
        "role_id": "4e89c299-05ab-4a6b-9c6b-f7d10a57a258",
        "role_name": "Scrum Master",
        "api_role": "SCRUM_MASTER",
        "is_primary": false
      }
    ],
    "primary_role_id": "10017a07-2be3-4d48-95d8-6ba90dbdca76",
    "daily_reporting": {
      "setting": null,
      "role_default": true,
      "source": "role"
    },
    "has_login": true,
    "last_login_at": "2026-12-23T11:37:53.438Z",
    "kept_roles": []
  }
}
```

## PATCH /employees/{id}

`PATCH /api/v1/employees/11615422-2156-471a-8a94-0865c1a145d9`

Request

```json
{
  "daily_reporting_required": false
}
```

Response 200

```json
{
  "data": {
    "employee_id": "11615422-2156-471a-8a94-0865c1a145d9",
    "employee_code": "T0008",
    "employee_name": "Paul",
    "email": "paul@tema-systems.com",
    "department_id": "1b25100a-8d6e-4215-89eb-640eef7b83cb",
    "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
    "reporting_manager_id": null,
    "account_status": "Active",
    "daily_reporting_required": false,
    "created_at": "2026-12-23T11:37:53.299Z",
    "department": {
      "department_id": "1b25100a-8d6e-4215-89eb-640eef7b83cb",
      "department_name": "ERP"
    },
    "team": {
      "team_id": "79845bff-853f-4550-97b9-8f911432ba79",
      "team_name": "X3"
    },
    "reporting_manager": null,
    "employee_roles": [
      {
        "is_primary": false,
        "role": {
          "role_id": "10017a07-2be3-4d48-95d8-6ba90dbdca76",
          "role_name": "Employee"
        }
      }
    ],
    "deleted_at": null,
    "teams_led": [],
    "api_role": "EMPLOYEE",
    "roles": [
      {
        "role_id": "10017a07-2be3-4d48-95d8-6ba90dbdca76",
        "role_name": "Employee",
        "api_role": "EMPLOYEE",
        "is_primary": true
      }
    ],
    "primary_role_id": "10017a07-2be3-4d48-95d8-6ba90dbdca76",
    "daily_reporting": {
      "setting": false,
      "role_default": true,
      "source": "employee"
    },
    "has_login": true,
    "last_login_at": null
  }
}
```

## GET /auth/me

`GET /api/v1/auth/me`

Response 200

```json
{
  "employee": {
    "employee_id": "5cbb0978-813e-4388-872b-274f6af66feb",
    "employee_code": "T0007",
    "employee_name": "John",
    "email": "john@tema-systems.com",
    "department_id": "7f826d72-7e93-498b-8de7-73ee416c930c",
    "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
    "reporting_manager_id": null,
    "account_status": "Active",
    "daily_reporting_required": null,
    "created_at": "2026-12-23T11:37:53.296Z",
    "department": {
      "department_id": "7f826d72-7e93-498b-8de7-73ee416c930c",
      "department_name": "Engineering"
    },
    "team": {
      "team_id": "889eba98-788b-4a9e-bbc4-aee87e39240b",
      "team_name": "Full Stack"
    },
    "reporting_manager": null,
    "employee_roles": [
      {
        "is_primary": true,
        "role": {
          "role_id": "10017a07-2be3-4d48-95d8-6ba90dbdca76",
          "role_name": "Employee"
        }
      },
      {
        "is_primary": false,
        "role": {
          "role_id": "4e89c299-05ab-4a6b-9c6b-f7d10a57a258",
          "role_name": "Scrum Master"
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
      "role_id": "10017a07-2be3-4d48-95d8-6ba90dbdca76",
      "role_name": "Employee",
      "api_role": "EMPLOYEE",
      "is_primary": true
    },
    {
      "role_id": "4e89c299-05ab-4a6b-9c6b-f7d10a57a258",
      "role_name": "Scrum Master",
      "api_role": "SCRUM_MASTER",
      "is_primary": false
    }
  ],
  "primary_role_id": "10017a07-2be3-4d48-95d8-6ba90dbdca76",
  "scrum_team_ids": [],
  "viewable_team_ids": [],
  "task_create_team_ids": [
    "889eba98-788b-4a9e-bbc4-aee87e39240b"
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
