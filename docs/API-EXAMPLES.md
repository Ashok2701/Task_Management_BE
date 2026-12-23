# TEMA NEXUS – request and response examples

Recorded from the running API (`npm run docs:examples`), with test data. Long lists are cut to two rows.
All calls need `Authorization: Bearer <accessToken>`.

## PUT /employees/{id}/scrum-teams

`PUT /api/v1/employees/0aaa50bd-22ee-40b4-957e-d88986e2aa36/scrum-teams`

Request

```json
{
  "team_ids": [
    "0b744987-e987-48ac-999c-2e6ec3a5335e"
  ]
}
```

Response 200

```json
{
  "data": {
    "employee_id": "0aaa50bd-22ee-40b4-957e-d88986e2aa36",
    "has_scrum_master_role": true,
    "teams": [
      {
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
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
  "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
  "project_id": "6f899863-d212-43f4-a261-79d91cb4cdca",
  "assigned_to": "3698ccd1-18f6-42f9-8384-efaf00b79022",
  "reviewer_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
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
    "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
    "task_number": "TSK-0000011",
    "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
    "project_id": "6f899863-d212-43f4-a261-79d91cb4cdca",
    "task_title": "Coke invoice export",
    "task_description": "Invoices from X3 must reach the portal",
    "task_category": "Other",
    "created_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "assigned_to": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "assigned_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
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
    "created_at": "2026-12-23T03:13:26.747Z",
    "updated_at": "2026-12-23T03:13:26.747Z",
    "deleted_at": null,
    "reviewer_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
    "planning": {
      "estimated_hours": 16,
      "remaining_hours": null,
      "expected_completion_date": null,
      "next_action": null,
      "updated_at": "2026-12-23T03:13:26.759Z"
    },
    "client": {
      "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
      "client_code": "COKE",
      "client_name": "Coke"
    },
    "project": {
      "project_id": "6f899863-d212-43f4-a261-79d91cb4cdca",
      "project_code": "COKE-ERP",
      "project_name": "Coke ERP"
    },
    "team": {
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
      "team_name": "Full Stack"
    },
    "creator": {
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "assignee": {
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "reviewer": {
      "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
      "employee_name": "FS Lead",
      "employee_code": "T0005",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "_count": {
      "task_dependencies": 0,
      "issues": 0,
      "task_attachments": 0,
      "task_updates": 0,
      "task_comments": 0
    },
    "assigner": {
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "87392a42-2781-4f49-b1e4-7e8ea7d1c6e2",
        "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
        "assigned_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "assigned_at": "2026-12-23T03:13:26.751Z",
        "unassigned_at": null,
        "assignment_note": null,
        "employee": {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
        },
        "assigner": {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
        },
        "team": {
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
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
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
          "team_name": "Full Stack",
          "roles": [
            "owner"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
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
      "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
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
    "submission_id": "2bd1e792-3fbb-4336-89ad-aa8d494f0ed7",
    "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "submission_date": "2026-12-22T00:00:00.000Z",
    "completed_work": "Export mapping finished",
    "work_in_progress": null,
    "new_tasks": null,
    "blockers": null,
    "dependencies": null,
    "plan_for_tomorrow": "Test with real invoices",
    "submitted_at": "2026-12-23T03:13:26.808Z",
    "updated_at": "2026-12-23T03:13:26.809Z",
    "first_submitted_at": "2026-12-23T03:13:26.808Z",
    "employee": {
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
      "team": {
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
        "team_name": "Full Stack"
      }
    },
    "task_updates": [
      {
        "task_update_id": "e618792a-cea4-4738-82fc-23b42910b212",
        "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "update_text": "Mapping of invoice header and lines",
        "progress_percentage": 40,
        "hours_spent": 5,
        "update_source": "Manual",
        "created_at": "2026-12-23T03:13:26.815Z",
        "work_date": "2026-12-22T00:00:00.000Z",
        "entry_type": "WorkLog",
        "blockers": "VPN is slow",
        "next_action": "Test import",
        "submission_id": "2bd1e792-3fbb-4336-89ad-aa8d494f0ed7",
        "client_entry_id": null,
        "updated_at": null,
        "updated_by": null,
        "deleted_at": null,
        "deleted_by": null,
        "employee": {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
        },
        "corrector": null,
        "task": {
          "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
          "task_number": "TSK-0000011",
          "task_title": "Coke invoice export",
          "status": "Assigned",
          "client": {
            "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
            "client_code": "COKE",
            "client_name": "Coke"
          },
          "project": {
            "project_id": "6f899863-d212-43f4-a261-79d91cb4cdca",
            "project_code": "COKE-ERP",
            "project_name": "Coke ERP"
          },
          "team": {
            "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
            "team_name": "Full Stack"
          }
        },
        "planning": {
          "estimated_hours": 16,
          "remaining_hours": null,
          "expected_completion_date": null,
          "next_action": "Test import",
          "updated_at": "2026-12-23T03:13:26.805Z"
        }
      }
    ],
    "day_entries": [
      {
        "task_update_id": "e618792a-cea4-4738-82fc-23b42910b212",
        "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "update_text": "Mapping of invoice header and lines",
        "progress_percentage": 40,
        "hours_spent": 5,
        "update_source": "Manual",
        "created_at": "2026-12-23T03:13:26.815Z",
        "work_date": "2026-12-22T00:00:00.000Z",
        "entry_type": "WorkLog",
        "blockers": "VPN is slow",
        "next_action": "Test import",
        "submission_id": "2bd1e792-3fbb-4336-89ad-aa8d494f0ed7",
        "client_entry_id": null,
        "updated_at": null,
        "updated_by": null,
        "deleted_at": null,
        "deleted_by": null,
        "employee": {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
        },
        "corrector": null,
        "task": {
          "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
          "task_number": "TSK-0000011",
          "task_title": "Coke invoice export",
          "status": "In_Progress",
          "client": {
            "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
            "client_code": "COKE",
            "client_name": "Coke"
          },
          "project": {
            "project_id": "6f899863-d212-43f4-a261-79d91cb4cdca",
            "project_code": "COKE-ERP",
            "project_name": "Coke ERP"
          },
          "team": {
            "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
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

`POST /api/v1/tasks/2fe17fd6-1649-457b-8766-59bd84b01387/updates`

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
    "task_update_id": "df242d25-3c8a-4251-ba3a-118f6a5ba015",
    "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
    "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "update_text": "Tested with 20 invoices",
    "progress_percentage": 60,
    "hours_spent": 3,
    "update_source": "Manual",
    "created_at": "2026-12-23T03:13:26.845Z",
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
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "corrector": null,
    "task": {
      "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
      "task_number": "TSK-0000011",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "client": {
        "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "project": {
        "project_id": "6f899863-d212-43f4-a261-79d91cb4cdca",
        "project_code": "COKE-ERP",
        "project_name": "Coke ERP"
      },
      "team": {
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
        "team_name": "Full Stack"
      }
    },
    "planning": {
      "estimated_hours": 16,
      "remaining_hours": 6,
      "expected_completion_date": null,
      "next_action": "Handle credit notes",
      "updated_at": "2026-12-23T03:13:26.839Z"
    }
  }
}
```

## PATCH /tasks/{id}/updates/{updateId}

`PATCH /api/v1/tasks/2fe17fd6-1649-457b-8766-59bd84b01387/updates/df242d25-3c8a-4251-ba3a-118f6a5ba015`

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
    "task_update_id": "df242d25-3c8a-4251-ba3a-118f6a5ba015",
    "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
    "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "update_text": "Tested with 20 invoices",
    "progress_percentage": 60,
    "hours_spent": 2.5,
    "update_source": "Manual",
    "created_at": "2026-12-23T03:13:26.845Z",
    "work_date": "2026-12-23T00:00:00.000Z",
    "entry_type": "WorkLog",
    "blockers": null,
    "next_action": "Handle credit notes",
    "submission_id": null,
    "client_entry_id": "6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21",
    "updated_at": "2026-12-23T03:13:26.867Z",
    "updated_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "deleted_at": null,
    "deleted_by": null,
    "employee": {
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "corrector": {
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "task": {
      "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
      "task_number": "TSK-0000011",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "client": {
        "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "project": {
        "project_id": "6f899863-d212-43f4-a261-79d91cb4cdca",
        "project_code": "COKE-ERP",
        "project_name": "Coke ERP"
      },
      "team": {
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
        "team_name": "Full Stack"
      }
    }
  }
}
```

## GET /tasks/{id}/updates

`GET /api/v1/tasks/2fe17fd6-1649-457b-8766-59bd84b01387/updates`

Response 200

```json
{
  "data": [
    {
      "task_update_id": "df242d25-3c8a-4251-ba3a-118f6a5ba015",
      "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "update_text": "Tested with 20 invoices",
      "progress_percentage": 60,
      "hours_spent": 2.5,
      "update_source": "Manual",
      "created_at": "2026-12-23T03:13:26.845Z",
      "work_date": "2026-12-23T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": null,
      "next_action": "Handle credit notes",
      "submission_id": null,
      "client_entry_id": "6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21",
      "updated_at": "2026-12-23T03:13:26.867Z",
      "updated_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "corrector": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      }
    },
    {
      "task_update_id": "e618792a-cea4-4738-82fc-23b42910b212",
      "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "update_text": "Mapping of invoice header and lines",
      "progress_percentage": 40,
      "hours_spent": 5,
      "update_source": "Manual",
      "created_at": "2026-12-23T03:13:26.815Z",
      "work_date": "2026-12-22T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": "VPN is slow",
      "next_action": "Test import",
      "submission_id": "2bd1e792-3fbb-4336-89ad-aa8d494f0ed7",
      "client_entry_id": null,
      "updated_at": null,
      "updated_by": null,
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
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

`GET /api/v1/tasks/2fe17fd6-1649-457b-8766-59bd84b01387/updates/df242d25-3c8a-4251-ba3a-118f6a5ba015/history`

Response 200

```json
{
  "data": {
    "entry": {
      "task_update_id": "df242d25-3c8a-4251-ba3a-118f6a5ba015",
      "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "update_text": "Tested with 20 invoices",
      "progress_percentage": 60,
      "hours_spent": 2.5,
      "update_source": "Manual",
      "created_at": "2026-12-23T03:13:26.845Z",
      "work_date": "2026-12-23T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": null,
      "next_action": "Handle credit notes",
      "submission_id": null,
      "client_entry_id": "6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21",
      "updated_at": "2026-12-23T03:13:26.867Z",
      "updated_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "corrector": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "task": {
        "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
        "task_number": "TSK-0000011",
        "task_title": "Coke invoice export",
        "status": "In_Progress",
        "client": {
          "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
          "client_code": "COKE",
          "client_name": "Coke"
        },
        "project": {
          "project_id": "6f899863-d212-43f4-a261-79d91cb4cdca",
          "project_code": "COKE-ERP",
          "project_name": "Coke ERP"
        },
        "team": {
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
          "team_name": "Full Stack"
        }
      }
    },
    "corrections": [
      {
        "audit_log_id": "a0493e6a-82ba-47fa-a860-927239082b57",
        "action": "WORK_LOG_CORRECT",
        "old_values": {
          "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
          "hours_spent": 3
        },
        "new_values": {
          "reason": "Lunch counted by mistake",
          "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
          "hours_spent": 2.5
        },
        "occurred_at": "2026-12-23T03:13:26.871Z",
        "actor": {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
        }
      }
    ]
  }
}
```

## GET /work-logs

`GET /api/v1/work-logs?from=2026-12-22&to=2026-12-23&team_id=0b744987-e987-48ac-999c-2e6ec3a5335e`

Response 200

```json
{
  "data": [
    {
      "task_update_id": "df242d25-3c8a-4251-ba3a-118f6a5ba015",
      "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "update_text": "Tested with 20 invoices",
      "progress_percentage": 60,
      "hours_spent": 2.5,
      "update_source": "Manual",
      "created_at": "2026-12-23T03:13:26.845Z",
      "work_date": "2026-12-23T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": null,
      "next_action": "Handle credit notes",
      "submission_id": null,
      "client_entry_id": "6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21",
      "updated_at": "2026-12-23T03:13:26.867Z",
      "updated_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "corrector": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "task": {
        "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
        "task_number": "TSK-0000011",
        "task_title": "Coke invoice export",
        "status": "In_Progress",
        "client": {
          "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
          "client_code": "COKE",
          "client_name": "Coke"
        },
        "project": {
          "project_id": "6f899863-d212-43f4-a261-79d91cb4cdca",
          "project_code": "COKE-ERP",
          "project_name": "Coke ERP"
        },
        "team": {
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
          "team_name": "Full Stack"
        }
      }
    },
    {
      "task_update_id": "e618792a-cea4-4738-82fc-23b42910b212",
      "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "update_text": "Mapping of invoice header and lines",
      "progress_percentage": 40,
      "hours_spent": 5,
      "update_source": "Manual",
      "created_at": "2026-12-23T03:13:26.815Z",
      "work_date": "2026-12-22T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": "VPN is slow",
      "next_action": "Test import",
      "submission_id": "2bd1e792-3fbb-4336-89ad-aa8d494f0ed7",
      "client_entry_id": null,
      "updated_at": null,
      "updated_by": null,
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "corrector": null,
      "task": {
        "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
        "task_number": "TSK-0000011",
        "task_title": "Coke invoice export",
        "status": "In_Progress",
        "client": {
          "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
          "client_code": "COKE",
          "client_name": "Coke"
        },
        "project": {
          "project_id": "6f899863-d212-43f4-a261-79d91cb4cdca",
          "project_code": "COKE-ERP",
          "project_name": "Coke ERP"
        },
        "team": {
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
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
        "key": "3698ccd1-18f6-42f9-8384-efaf00b79022",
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

`POST /api/v1/tasks/2fe17fd6-1649-457b-8766-59bd84b01387/dependencies`

Request

```json
{
  "dependency_team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
  "dependency_description": "Enable the invoice endpoint in X3",
  "reason": "Only the X3 team has access",
  "due_date": "2026-12-26"
}
```

Response 201

```json
{
  "data": {
    "dependency_id": "d2a9a1d8-3ed8-43f0-a5ff-9f08dabf226c",
    "main_task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
    "dependency_team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
    "allocated_employee_id": null,
    "dependency_description": "Enable the invoice endpoint in X3",
    "status": "Assigned",
    "assigned_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "assigned_at": "2026-12-23T03:13:26.936Z",
    "due_date": "2026-12-26T00:00:00.000Z",
    "completed_at": null,
    "created_at": "2026-12-23T03:13:26.936Z",
    "updated_at": "2026-12-23T03:13:26.936Z",
    "reason": "Only the X3 team has access",
    "acknowledged_at": null,
    "acknowledged_by": null,
    "main_task": {
      "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
      "task_number": "TSK-0000011",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "priority": "High",
      "due_date": "2026-12-22T00:00:00.000Z",
      "created_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "assigned_to": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "client": {
        "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "team": {
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
        "team_name": "Full Stack"
      }
    },
    "allocated_employee": null,
    "assigner": {
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "acknowledger": null,
    "dependency_team": {
      "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
      "team_name": "X3",
      "team_lead_employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed"
    },
    "is_overdue": false,
    "awaiting_allocation": true,
    "requires_lead_acceptance": false
  }
}
```

## POST /dependencies/{id}/status

`POST /api/v1/dependencies/d2a9a1d8-3ed8-43f0-a5ff-9f08dabf226c/status`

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
    "dependency_id": "d2a9a1d8-3ed8-43f0-a5ff-9f08dabf226c",
    "main_task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
    "dependency_team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
    "allocated_employee_id": null,
    "dependency_description": "Enable the invoice endpoint in X3",
    "status": "Acknowledged",
    "assigned_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "assigned_at": "2026-12-23T03:13:26.936Z",
    "due_date": "2026-12-26T00:00:00.000Z",
    "completed_at": null,
    "created_at": "2026-12-23T03:13:26.936Z",
    "updated_at": "2026-12-23T03:13:26.962Z",
    "reason": "Only the X3 team has access",
    "acknowledged_at": "2026-12-23T03:13:26.962Z",
    "acknowledged_by": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
    "main_task": {
      "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
      "task_number": "TSK-0000011",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "priority": "High",
      "due_date": "2026-12-22T00:00:00.000Z",
      "created_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "assigned_to": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "client": {
        "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "team": {
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
        "team_name": "Full Stack"
      }
    },
    "allocated_employee": null,
    "assigner": {
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "acknowledger": {
      "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
      "employee_name": "X3 Lead",
      "employee_code": "T0006",
      "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
    },
    "dependency_team": {
      "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
      "team_name": "X3",
      "team_lead_employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed"
    },
    "is_overdue": false,
    "awaiting_allocation": true
  }
}
```

## POST /dependencies/{id}/accept

`POST /api/v1/dependencies/d2a9a1d8-3ed8-43f0-a5ff-9f08dabf226c/accept`

Request

```json
{
  "allocated_employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d"
}
```

Response 200

```json
{
  "data": {
    "dependency_id": "d2a9a1d8-3ed8-43f0-a5ff-9f08dabf226c",
    "main_task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
    "dependency_team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
    "allocated_employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
    "dependency_description": "Enable the invoice endpoint in X3",
    "status": "Acknowledged",
    "assigned_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "assigned_at": "2026-12-23T03:13:26.936Z",
    "due_date": "2026-12-26T00:00:00.000Z",
    "completed_at": null,
    "created_at": "2026-12-23T03:13:26.936Z",
    "updated_at": "2026-12-23T03:13:26.983Z",
    "reason": "Only the X3 team has access",
    "acknowledged_at": "2026-12-23T03:13:26.962Z",
    "acknowledged_by": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
    "main_task": {
      "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
      "task_number": "TSK-0000011",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "priority": "High",
      "due_date": "2026-12-22T00:00:00.000Z",
      "created_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "assigned_to": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "client": {
        "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "team": {
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
        "team_name": "Full Stack"
      }
    },
    "allocated_employee": {
      "employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
      "employee_name": "Paul",
      "employee_code": "T0008",
      "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
    },
    "assigner": {
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "acknowledger": {
      "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
      "employee_name": "X3 Lead",
      "employee_code": "T0006",
      "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
    },
    "dependency_team": {
      "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
      "team_name": "X3",
      "team_lead_employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed"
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
      "dependency_id": "d2a9a1d8-3ed8-43f0-a5ff-9f08dabf226c",
      "main_task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
      "dependency_team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
      "allocated_employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
      "dependency_description": "Enable the invoice endpoint in X3",
      "status": "Acknowledged",
      "assigned_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "assigned_at": "2026-12-23T03:13:26.936Z",
      "due_date": "2026-12-26T00:00:00.000Z",
      "completed_at": null,
      "created_at": "2026-12-23T03:13:26.936Z",
      "updated_at": "2026-12-23T03:13:26.983Z",
      "reason": "Only the X3 team has access",
      "acknowledged_at": "2026-12-23T03:13:26.962Z",
      "acknowledged_by": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
      "main_task": {
        "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
        "task_number": "TSK-0000011",
        "task_title": "Coke invoice export",
        "status": "In_Progress",
        "priority": "High",
        "due_date": "2026-12-22T00:00:00.000Z",
        "created_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "assigned_to": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "client": {
          "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
          "client_code": "COKE",
          "client_name": "Coke"
        },
        "team": {
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
          "team_name": "Full Stack"
        }
      },
      "allocated_employee": {
        "employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
        "employee_name": "Paul",
        "employee_code": "T0008",
        "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
      },
      "assigner": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "acknowledger": {
        "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
      },
      "dependency_team": {
        "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
        "team_name": "X3",
        "team_lead_employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed"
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

`POST /api/v1/tasks/2fe17fd6-1649-457b-8766-59bd84b01387/comments`

Request

```json
{
  "comment_text": "Can you check the VAT rounding?",
  "mentions": [
    "2edd9ba0-60d9-4a3d-924c-77d82530c380"
  ]
}
```

Response 201

```json
{
  "data": {
    "comment_id": "41029fc0-9547-4fce-af4e-d2404a64b91a",
    "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
    "parent_comment_id": null,
    "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "comment_text": "Can you check the VAT rounding?",
    "created_at": "2026-12-23T03:13:27.016Z",
    "edited_at": null,
    "deleted_at": null,
    "author": {
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "is_deleted": false,
    "is_edited": false,
    "mentions": [
      {
        "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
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

`GET /api/v1/tasks/2fe17fd6-1649-457b-8766-59bd84b01387/comments`

Response 200

```json
{
  "data": [
    {
      "comment_id": "41029fc0-9547-4fce-af4e-d2404a64b91a",
      "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
      "parent_comment_id": null,
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "comment_text": "Can you check the VAT rounding?",
      "created_at": "2026-12-23T03:13:27.016Z",
      "edited_at": null,
      "deleted_at": null,
      "author": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "is_deleted": false,
      "is_edited": false,
      "mentions": [
        {
          "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
        }
      ],
      "permissions": {
        "can_edit": true,
        "can_delete": true
      },
      "replies": [
        {
          "comment_id": "e9fdd7f9-d000-4112-b08a-dd7816c3331a",
          "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
          "parent_comment_id": "41029fc0-9547-4fce-af4e-d2404a64b91a",
          "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
          "comment_text": "Looks right to me",
          "created_at": "2026-12-23T03:13:27.031Z",
          "edited_at": null,
          "deleted_at": null,
          "author": {
            "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
            "employee_name": "FS Lead",
            "employee_code": "T0005",
            "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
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

`GET /api/v1/tasks/2fe17fd6-1649-457b-8766-59bd84b01387/mentionable?q=lead`

Response 200

```json
{
  "data": [
    {
      "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
      "employee_name": "FS Lead",
      "employee_code": "T0005",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
      "team": {
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
        "team_name": "Full Stack"
      }
    },
    {
      "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
      "employee_name": "X3 Lead",
      "employee_code": "T0006",
      "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
      "team": {
        "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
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

`POST /api/v1/tasks/8f5db956-5422-46ec-8e68-b7d6521abe50/claim`

Response 200

```json
{
  "data": {
    "task_id": "8f5db956-5422-46ec-8e68-b7d6521abe50",
    "task_number": "TSK-0000012",
    "client_id": null,
    "project_id": null,
    "task_title": "Update the user guide",
    "task_description": null,
    "task_category": "Other",
    "created_by": "91e35e33-84d4-4829-9d11-74d7197cd1b2",
    "assigned_to": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "assigned_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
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
    "created_at": "2026-12-23T03:13:26.783Z",
    "updated_at": "2026-12-23T03:13:27.116Z",
    "deleted_at": null,
    "reviewer_id": null,
    "planning": null,
    "client": null,
    "project": null,
    "team": {
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
      "team_name": "Full Stack"
    },
    "creator": {
      "employee_id": "91e35e33-84d4-4829-9d11-74d7197cd1b2",
      "employee_name": "Manager",
      "employee_code": "T0003",
      "team_id": null
    },
    "assignee": {
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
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
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "5a143b06-6ebd-4b92-9a29-2c653583c255",
        "task_id": "8f5db956-5422-46ec-8e68-b7d6521abe50",
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
        "assigned_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "assigned_at": "2026-12-23T03:13:27.122Z",
        "unassigned_at": null,
        "assignment_note": "Claimed from the team queue",
        "employee": {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
        },
        "assigner": {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
        },
        "team": {
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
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
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
          "team_name": "Full Stack",
          "roles": [
            "owner"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "91e35e33-84d4-4829-9d11-74d7197cd1b2",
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

`POST /api/v1/tasks/8f5db956-5422-46ec-8e68-b7d6521abe50/transfer`

Request

```json
{
  "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
  "reason": "The guide is about X3 screens",
  "assigned_to": "1955d6f0-e12d-43b2-be1d-516d9839dc0d"
}
```

Response 200

```json
{
  "data": {
    "task_id": "8f5db956-5422-46ec-8e68-b7d6521abe50",
    "task_number": "TSK-0000012",
    "client_id": null,
    "project_id": null,
    "task_title": "Update the user guide",
    "task_description": null,
    "task_category": "Other",
    "created_by": "91e35e33-84d4-4829-9d11-74d7197cd1b2",
    "assigned_to": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
    "assigned_by": "91e35e33-84d4-4829-9d11-74d7197cd1b2",
    "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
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
    "created_at": "2026-12-23T03:13:26.783Z",
    "updated_at": "2026-12-23T03:13:27.150Z",
    "deleted_at": null,
    "reviewer_id": null,
    "planning": null,
    "client": null,
    "project": null,
    "team": {
      "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
      "team_name": "X3"
    },
    "creator": {
      "employee_id": "91e35e33-84d4-4829-9d11-74d7197cd1b2",
      "employee_name": "Manager",
      "employee_code": "T0003",
      "team_id": null
    },
    "assignee": {
      "employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
      "employee_name": "Paul",
      "employee_code": "T0008",
      "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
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
      "employee_id": "91e35e33-84d4-4829-9d11-74d7197cd1b2",
      "employee_name": "Manager",
      "employee_code": "T0003",
      "team_id": null
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "2fd0cfb5-08f0-49a3-a715-e4c4066c7638",
        "task_id": "8f5db956-5422-46ec-8e68-b7d6521abe50",
        "employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
        "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
        "assigned_by": "91e35e33-84d4-4829-9d11-74d7197cd1b2",
        "assigned_at": "2026-12-23T03:13:27.156Z",
        "unassigned_at": null,
        "assignment_note": "Transfer: The guide is about X3 screens",
        "employee": {
          "employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
        },
        "assigner": {
          "employee_id": "91e35e33-84d4-4829-9d11-74d7197cd1b2",
          "employee_name": "Manager",
          "employee_code": "T0003",
          "team_id": null
        },
        "team": {
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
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
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
          "team_name": "X3",
          "roles": [
            "owner"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "91e35e33-84d4-4829-9d11-74d7197cd1b2",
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

`GET /api/v1/tasks/8f5db956-5422-46ec-8e68-b7d6521abe50/transfers`

Response 200

```json
{
  "data": [
    {
      "transfer_id": "bfd6faaa-f215-4819-b930-f125f47e947f",
      "task_id": "8f5db956-5422-46ec-8e68-b7d6521abe50",
      "from_team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
      "to_team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
      "from_employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "to_employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
      "reason": "The guide is about X3 screens",
      "transferred_by": "91e35e33-84d4-4829-9d11-74d7197cd1b2",
      "transferred_at": "2026-12-23T03:13:27.158Z",
      "from_team": {
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
        "team_name": "Full Stack"
      },
      "to_team": {
        "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
        "team_name": "X3"
      },
      "from_employee": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "to_employee": {
        "employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
        "employee_name": "Paul",
        "employee_code": "T0008",
        "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
      },
      "transferrer": {
        "employee_id": "91e35e33-84d4-4829-9d11-74d7197cd1b2",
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
  "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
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
          "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
        },
        "title": "Reminder: daily update for 2026-12-23",
        "message": "Please close your day before 19:00\n\nYour daily update has not been submitted yet."
      },
      {
        "employee": {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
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
      "reminder_id": "8641d565-e194-4cb5-81ae-9a2b1b523d6e",
      "reminder_type": "daily_update",
      "recipient_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
      "entity_type": "daily_submission",
      "entity_id": null,
      "reminder_date": "2026-12-23T00:00:00.000Z",
      "message": "Please close your day before 19:00\n\nYour daily update has not been submitted yet.",
      "sent_by": "0aaa50bd-22ee-40b4-957e-d88986e2aa36",
      "sent_at": "2026-12-23T03:13:27.219Z",
      "recipient": {
        "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "sender": {
        "employee_id": "0aaa50bd-22ee-40b4-957e-d88986e2aa36",
        "employee_name": "Sam",
        "employee_code": null,
        "team_id": null
      }
    },
    {
      "reminder_id": "bf75515e-1ee8-49ae-bb05-b43d47583ae9",
      "reminder_type": "daily_update",
      "recipient_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "entity_type": "daily_submission",
      "entity_id": null,
      "reminder_date": "2026-12-23T00:00:00.000Z",
      "message": "Please close your day before 19:00\n\nYou have logged work but not submitted your day yet.",
      "sent_by": "0aaa50bd-22ee-40b4-957e-d88986e2aa36",
      "sent_at": "2026-12-23T03:13:27.219Z",
      "recipient": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "sender": {
        "employee_id": "0aaa50bd-22ee-40b4-957e-d88986e2aa36",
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

`POST /api/v1/tasks/2fe17fd6-1649-457b-8766-59bd84b01387/escalate`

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
    "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
    "task_number": "TSK-0000011",
    "notified": [
      {
        "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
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
  "employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
  "date_from": "2026-12-28",
  "date_to": "2026-12-30",
  "title": "Annual leave"
}
```

Response 201

```json
{
  "data": {
    "calendar_id": "d99ddeb7-49e4-4b7b-8718-c07370eb50b9",
    "entry_type": "Leave",
    "employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
    "date_from": "2026-12-28T00:00:00.000Z",
    "date_to": "2026-12-30T00:00:00.000Z",
    "title": "Annual leave",
    "created_by": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
    "created_at": "2026-12-23T03:13:27.258Z",
    "employee": {
      "employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
      "employee_name": "Paul",
      "employee_code": "T0008",
      "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
    },
    "creator": {
      "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
      "employee_name": "X3 Lead",
      "employee_code": "T0006",
      "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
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
      "calendar_id": "d99ddeb7-49e4-4b7b-8718-c07370eb50b9",
      "entry_type": "Leave",
      "employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
      "date_from": "2026-12-28T00:00:00.000Z",
      "date_to": "2026-12-30T00:00:00.000Z",
      "title": "Annual leave",
      "created_by": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
      "created_at": "2026-12-23T03:13:27.258Z",
      "employee": {
        "employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
        "employee_name": "Paul",
        "employee_code": "T0008",
        "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
      },
      "creator": {
        "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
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

`POST /api/v1/tasks/2fe17fd6-1649-457b-8766-59bd84b01387/status`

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
    "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
    "task_number": "TSK-0000011",
    "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
    "project_id": "6f899863-d212-43f4-a261-79d91cb4cdca",
    "task_title": "Coke invoice export",
    "task_description": "Invoices from X3 must reach the portal",
    "task_category": "Other",
    "created_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "assigned_to": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "assigned_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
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
    "created_at": "2026-12-23T03:13:26.747Z",
    "updated_at": "2026-12-23T03:13:27.275Z",
    "deleted_at": null,
    "reviewer_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
    "planning": {
      "estimated_hours": 16,
      "remaining_hours": 6,
      "expected_completion_date": null,
      "next_action": "Handle credit notes",
      "updated_at": "2026-12-23T03:13:26.839Z"
    },
    "client": {
      "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
      "client_code": "COKE",
      "client_name": "Coke"
    },
    "project": {
      "project_id": "6f899863-d212-43f4-a261-79d91cb4cdca",
      "project_code": "COKE-ERP",
      "project_name": "Coke ERP"
    },
    "team": {
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
      "team_name": "Full Stack"
    },
    "creator": {
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "assignee": {
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "reviewer": {
      "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
      "employee_name": "FS Lead",
      "employee_code": "T0005",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "_count": {
      "task_dependencies": 1,
      "issues": 0,
      "task_attachments": 0,
      "task_updates": 5,
      "task_comments": 2
    },
    "assigner": {
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "87392a42-2781-4f49-b1e4-7e8ea7d1c6e2",
        "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
        "assigned_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "assigned_at": "2026-12-23T03:13:26.751Z",
        "unassigned_at": null,
        "assignment_note": null,
        "employee": {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
        },
        "assigner": {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
        },
        "team": {
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
          "team_name": "Full Stack"
        }
      }
    ],
    "task_dependencies": [
      {
        "dependency_id": "d2a9a1d8-3ed8-43f0-a5ff-9f08dabf226c",
        "main_task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
        "dependency_team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
        "allocated_employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
        "dependency_description": "Enable the invoice endpoint in X3",
        "status": "Acknowledged",
        "assigned_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "assigned_at": "2026-12-23T03:13:26.936Z",
        "due_date": "2026-12-26T00:00:00.000Z",
        "completed_at": null,
        "created_at": "2026-12-23T03:13:26.936Z",
        "updated_at": "2026-12-23T03:13:26.983Z",
        "reason": "Only the X3 team has access",
        "acknowledged_at": "2026-12-23T03:13:26.962Z",
        "acknowledged_by": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
        "allocated_employee": {
          "employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
        },
        "assigner": {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
        },
        "dependency_team": {
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
          "team_name": "X3",
          "team_lead_employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed"
        }
      }
    ],
    "issues": [],
    "task_attachments": [],
    "is_overdue": true,
    "completed_at": null,
    "overdue_days": 1,
    "latest_update": {
      "task_update_id": "8b626a65-d7f7-45ec-b5f9-7385793d0cde",
      "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
      "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
      "update_text": "Dependency on X3 allocated to Paul",
      "progress_percentage": null,
      "hours_spent": null,
      "update_source": "Manual",
      "created_at": "2026-12-23T03:13:26.993Z",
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
        "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
      }
    },
    "days_since_last_update": 0,
    "expected_completion_date": "2026-12-22T00:00:00.000Z",
    "recent_updates": [
      {
        "task_update_id": "8b626a65-d7f7-45ec-b5f9-7385793d0cde",
        "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
        "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
        "update_text": "Dependency on X3 allocated to Paul",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "created_at": "2026-12-23T03:13:26.993Z",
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
          "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
        }
      },
      {
        "task_update_id": "f8ff76e9-01c9-43dc-b2ee-2565f128e4e0",
        "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
        "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
        "update_text": "Dependency on X3: Assigned → Acknowledged",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "created_at": "2026-12-23T03:13:26.967Z",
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
          "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
        }
      }
    ],
    "participants": {
      "teams": [
        {
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
          "team_name": "Full Stack",
          "roles": [
            "owner"
          ]
        },
        {
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
          "team_name": "X3",
          "roles": [
            "dependency"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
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

`GET /api/v1/tasks/2fe17fd6-1649-457b-8766-59bd84b01387`

Response 200

```json
{
  "data": {
    "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
    "task_number": "TSK-0000011",
    "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
    "project_id": "6f899863-d212-43f4-a261-79d91cb4cdca",
    "task_title": "Coke invoice export",
    "task_description": "Invoices from X3 must reach the portal",
    "task_category": "Other",
    "created_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "assigned_to": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "assigned_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
    "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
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
    "created_at": "2026-12-23T03:13:26.747Z",
    "updated_at": "2026-12-23T03:13:27.275Z",
    "deleted_at": null,
    "reviewer_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
    "planning": {
      "estimated_hours": 16,
      "remaining_hours": 6,
      "expected_completion_date": null,
      "next_action": "Handle credit notes",
      "updated_at": "2026-12-23T03:13:26.839Z"
    },
    "client": {
      "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
      "client_code": "COKE",
      "client_name": "Coke"
    },
    "project": {
      "project_id": "6f899863-d212-43f4-a261-79d91cb4cdca",
      "project_code": "COKE-ERP",
      "project_name": "Coke ERP"
    },
    "team": {
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
      "team_name": "Full Stack"
    },
    "creator": {
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "assignee": {
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "reviewer": {
      "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
      "employee_name": "FS Lead",
      "employee_code": "T0005",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "_count": {
      "task_dependencies": 1,
      "issues": 0,
      "task_attachments": 0,
      "task_updates": 5,
      "task_comments": 2
    },
    "assigner": {
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "87392a42-2781-4f49-b1e4-7e8ea7d1c6e2",
        "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
        "assigned_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "assigned_at": "2026-12-23T03:13:26.751Z",
        "unassigned_at": null,
        "assignment_note": null,
        "employee": {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
        },
        "assigner": {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
        },
        "team": {
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
          "team_name": "Full Stack"
        }
      }
    ],
    "task_dependencies": [
      {
        "dependency_id": "d2a9a1d8-3ed8-43f0-a5ff-9f08dabf226c",
        "main_task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
        "dependency_team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
        "allocated_employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
        "dependency_description": "Enable the invoice endpoint in X3",
        "status": "Acknowledged",
        "assigned_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "assigned_at": "2026-12-23T03:13:26.936Z",
        "due_date": "2026-12-26T00:00:00.000Z",
        "completed_at": null,
        "created_at": "2026-12-23T03:13:26.936Z",
        "updated_at": "2026-12-23T03:13:26.983Z",
        "reason": "Only the X3 team has access",
        "acknowledged_at": "2026-12-23T03:13:26.962Z",
        "acknowledged_by": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
        "allocated_employee": {
          "employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
        },
        "assigner": {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
        },
        "dependency_team": {
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
          "team_name": "X3",
          "team_lead_employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed"
        }
      }
    ],
    "issues": [],
    "task_attachments": [],
    "is_overdue": true,
    "completed_at": null,
    "overdue_days": 1,
    "latest_update": {
      "task_update_id": "8b626a65-d7f7-45ec-b5f9-7385793d0cde",
      "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
      "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
      "update_text": "Dependency on X3 allocated to Paul",
      "progress_percentage": null,
      "hours_spent": null,
      "update_source": "Manual",
      "created_at": "2026-12-23T03:13:26.993Z",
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
        "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
      }
    },
    "days_since_last_update": 0,
    "expected_completion_date": "2026-12-22T00:00:00.000Z",
    "recent_updates": [
      {
        "task_update_id": "8b626a65-d7f7-45ec-b5f9-7385793d0cde",
        "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
        "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
        "update_text": "Dependency on X3 allocated to Paul",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "created_at": "2026-12-23T03:13:26.993Z",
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
          "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
        }
      },
      {
        "task_update_id": "f8ff76e9-01c9-43dc-b2ee-2565f128e4e0",
        "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
        "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
        "update_text": "Dependency on X3: Assigned → Acknowledged",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "created_at": "2026-12-23T03:13:26.967Z",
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
          "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
        }
      }
    ],
    "participants": {
      "teams": [
        {
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
          "team_name": "Full Stack",
          "roles": [
            "owner"
          ]
        },
        {
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
          "team_name": "X3",
          "roles": [
            "dependency"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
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
      "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
      "task_number": "TSK-0000011",
      "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
      "project_id": "6f899863-d212-43f4-a261-79d91cb4cdca",
      "task_title": "Coke invoice export",
      "task_description": "Invoices from X3 must reach the portal",
      "task_category": "Other",
      "created_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "assigned_to": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "assigned_by": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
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
      "created_at": "2026-12-23T03:13:26.747Z",
      "updated_at": "2026-12-23T03:13:27.275Z",
      "deleted_at": null,
      "reviewer_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
      "planning": {
        "estimated_hours": 16,
        "remaining_hours": 6,
        "expected_completion_date": null,
        "next_action": "Handle credit notes",
        "updated_at": "2026-12-23T03:13:26.839Z"
      },
      "client": {
        "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "project": {
        "project_id": "6f899863-d212-43f4-a261-79d91cb4cdca",
        "project_code": "COKE-ERP",
        "project_name": "Coke ERP"
      },
      "team": {
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
        "team_name": "Full Stack"
      },
      "creator": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "assignee": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "reviewer": {
        "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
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
        "task_update_id": "8b626a65-d7f7-45ec-b5f9-7385793d0cde",
        "update_text": "Dependency on X3 allocated to Paul",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "work_date": "2026-12-23T00:00:00.000Z",
        "created_at": "2026-12-23T03:13:26.993Z",
        "employee": {
          "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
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

`GET /api/v1/tasks/2fe17fd6-1649-457b-8766-59bd84b01387/timeline?order=asc`

Response 200

```json
{
  "data": [
    {
      "id": "c54ca8d5-355d-4b9a-a8d4-cd783757a1ae",
      "type": "created",
      "event": "task_created",
      "at": "2026-12-23T03:13:26.744Z",
      "actor": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "title": "John created the task",
      "text": null,
      "data": {
        "from_status": null,
        "to_status": "Assigned"
      }
    },
    {
      "id": "87392a42-2781-4f49-b1e4-7e8ea7d1c6e2",
      "type": "assignment",
      "event": "assigned",
      "at": "2026-12-23T03:13:26.751Z",
      "actor": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "title": "John took the task",
      "text": null,
      "data": {
        "employee": {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
        }
      }
    },
    {
      "id": "8172de40-19a8-4a26-99ea-07da5decac9c",
      "type": "status",
      "event": "status_changed",
      "at": "2026-12-23T03:13:26.805Z",
      "actor": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "title": "John moved the task from Assigned to In Progress",
      "text": "Progress update",
      "data": {
        "from_status": "Assigned",
        "to_status": "In_Progress"
      }
    },
    {
      "id": "e618792a-cea4-4738-82fc-23b42910b212",
      "type": "work_log",
      "event": "work_logged",
      "at": "2026-12-23T03:13:26.815Z",
      "actor": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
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
      "id": "df242d25-3c8a-4251-ba3a-118f6a5ba015",
      "type": "work_log",
      "event": "work_logged",
      "at": "2026-12-23T03:13:26.845Z",
      "actor": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "title": "John logged work (2.5 h)",
      "text": "Tested with 20 invoices",
      "data": {
        "work_date": "2026-12-23",
        "hours_spent": 2.5,
        "progress_percentage": 60,
        "blockers": null,
        "next_action": "Handle credit notes",
        "corrected_at": "2026-12-23T03:13:26.867Z",
        "source": "Manual"
      }
    },
    {
      "id": "d2a9a1d8-3ed8-43f0-a5ff-9f08dabf226c",
      "type": "dependency",
      "event": "dependency_raised",
      "at": "2026-12-23T03:13:26.936Z",
      "actor": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "title": "John asked X3 for help",
      "text": "Enable the invoice endpoint in X3\nReason: Only the X3 team has access",
      "data": {
        "dependency_id": "d2a9a1d8-3ed8-43f0-a5ff-9f08dabf226c",
        "team": {
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
          "team_name": "X3"
        },
        "allocated_employee": {
          "employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
        },
        "status": "Acknowledged"
      }
    },
    {
      "id": "4faa2fed-c492-4cee-8fc3-b766ea44ea09",
      "type": "dependency",
      "event": "dependency_status_changed",
      "at": "2026-12-23T03:13:26.972Z",
      "actor": {
        "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
      },
      "title": "X3 Lead moved the X3 dependency to Acknowledged",
      "text": null,
      "data": {
        "dependency_id": "d2a9a1d8-3ed8-43f0-a5ff-9f08dabf226c",
        "team": {
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
          "team_name": "X3"
        },
        "allocated_employee": {
          "employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
        },
        "status": "Acknowledged",
        "from_status": "Assigned",
        "to_status": "Acknowledged"
      }
    },
    {
      "id": "aabb7d28-4d72-4cd6-b828-692652a10551",
      "type": "dependency",
      "event": "dependency_changed",
      "at": "2026-12-23T03:13:26.994Z",
      "actor": {
        "employee_id": "a7bacd64-23fb-4cd4-b8a4-197d598472ed",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
      },
      "title": "X3 Lead accepted and assigned the dependency on X3",
      "text": null,
      "data": {
        "dependency_id": "d2a9a1d8-3ed8-43f0-a5ff-9f08dabf226c",
        "team": {
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf",
          "team_name": "X3"
        },
        "allocated_employee": {
          "employee_id": "1955d6f0-e12d-43b2-be1d-516d9839dc0d",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "ef4aae04-3f4d-4840-a996-844efa85ecaf"
        },
        "status": "Acknowledged"
      }
    },
    {
      "id": "41029fc0-9547-4fce-af4e-d2404a64b91a",
      "type": "comment",
      "event": "commented",
      "at": "2026-12-23T03:13:27.016Z",
      "actor": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "title": "John commented",
      "text": "Can you check the VAT rounding?",
      "data": {
        "parent_comment_id": null,
        "mentions": [
          {
            "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
            "employee_name": "FS Lead",
            "employee_code": "T0005",
            "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
          }
        ],
        "edited_at": null
      }
    },
    {
      "id": "e9fdd7f9-d000-4112-b08a-dd7816c3331a",
      "type": "comment",
      "event": "replied",
      "at": "2026-12-23T03:13:27.031Z",
      "actor": {
        "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
      },
      "title": "FS Lead replied",
      "text": "Looks right to me",
      "data": {
        "parent_comment_id": "41029fc0-9547-4fce-af4e-d2404a64b91a",
        "mentions": [],
        "edited_at": null
      }
    },
    {
      "id": "3c09a333-2ff5-4a1d-87b8-c11a82fa7c8b",
      "at": "2026-12-23T03:13:27.249Z",
      "actor": {
        "employee_id": "0aaa50bd-22ee-40b4-957e-d88986e2aa36",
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
      "id": "589f921a-35b8-4dd4-b676-f7bd8d650126",
      "type": "verification",
      "event": "sent_for_verification",
      "at": "2026-12-23T03:13:27.275Z",
      "actor": {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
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
        "settings:manage"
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
    "viewable_team_ids": [
      "0b744987-e987-48ac-999c-2e6ec3a5335e"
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
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
    },
    "status": "Late",
    "submission": {
      "submission_id": "2bd1e792-3fbb-4336-89ad-aa8d494f0ed7",
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "submission_date": "2026-12-22T00:00:00.000Z",
      "completed_work": "Export mapping finished",
      "work_in_progress": null,
      "new_tasks": null,
      "blockers": null,
      "dependencies": null,
      "plan_for_tomorrow": "Test with real invoices",
      "submitted_at": "2026-12-23T03:13:26.808Z",
      "updated_at": "2026-12-23T03:13:26.809Z",
      "first_submitted_at": "2026-12-23T03:13:26.808Z"
    },
    "entries": [
      {
        "task_update_id": "e618792a-cea4-4738-82fc-23b42910b212",
        "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "update_text": "Mapping of invoice header and lines",
        "progress_percentage": 40,
        "hours_spent": 5,
        "update_source": "Manual",
        "created_at": "2026-12-23T03:13:26.815Z",
        "work_date": "2026-12-22T00:00:00.000Z",
        "entry_type": "WorkLog",
        "blockers": "VPN is slow",
        "next_action": "Test import",
        "submission_id": "2bd1e792-3fbb-4336-89ad-aa8d494f0ed7",
        "client_entry_id": null,
        "updated_at": null,
        "updated_by": null,
        "deleted_at": null,
        "deleted_by": null,
        "employee": {
          "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e"
        },
        "corrector": null,
        "task": {
          "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
          "task_number": "TSK-0000011",
          "task_title": "Coke invoice export",
          "status": "Ready_for_Testing",
          "client": {
            "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
            "client_code": "COKE",
            "client_name": "Coke"
          },
          "project": {
            "project_id": "6f899863-d212-43f4-a261-79d91cb4cdca",
            "project_code": "COKE-ERP",
            "project_name": "Coke ERP"
          },
          "team": {
            "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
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
      "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
      "employee_name": "FS Lead",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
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
      "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
      "employee_name": "John",
      "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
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
        "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
        "email": "fs.lead@tema-systems.com",
        "team": {
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
          "team_name": "Full Stack"
        }
      },
      {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
        "email": "john@tema-systems.com",
        "team": {
          "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
          "team_name": "Full Stack"
        }
      }
    ],
    "on_leave": []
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
        "submission_id": "2bd1e792-3fbb-4336-89ad-aa8d494f0ed7",
        "submission_date": "2026-12-22T00:00:00.000Z",
        "submitted_at": "2026-12-23T03:13:26.808Z",
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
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
        "next_planned_activities": "Test with real invoices\nTSK-0000011: Handle credit notes",
        "blocked_tasks": [],
        "open_tasks_outlook": [
          {
            "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
            "task_number": "TSK-0000011",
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
        "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
        "task_number": "TSK-0000011",
        "task_title": "Coke invoice export",
        "status": "Ready_for_Testing",
        "priority": "High",
        "client_name": "Coke",
        "project_name": "Coke ERP",
        "team_name": "Full Stack",
        "assigned_to": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "assignee_name": "John",
        "created_at": "2026-12-23T03:13:26.747Z",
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
        "id": "d2a9a1d8-3ed8-43f0-a5ff-9f08dabf226c",
        "task_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
        "description": "Enable the invoice endpoint in X3",
        "waiting_on_team": "X3",
        "waiting_on_employee": "Paul",
        "status": "Acknowledged",
        "due_date": "2026-12-26T00:00:00.000Z",
        "since": "2026-12-23T03:13:26.936Z",
        "client_id": "af11dc76-f93d-4958-b8db-3ebcf0706616",
        "task_number": "TSK-0000011",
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
      "compliance_percent": 100
    },
    "rows": [
      {
        "employee_id": "3698ccd1-18f6-42f9-8384-efaf00b79022",
        "employee_name": "John",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
        "team_name": "Full Stack",
        "expected_days": 1,
        "submitted": 0,
        "late": 1,
        "missing": 0,
        "on_leave": 0,
        "holidays": 0,
        "hours_logged": 7.5,
        "last_submission_date": "2026-12-22",
        "compliance_percent": 100,
        "on_time_percent": 0
      },
      {
        "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
        "employee_name": "FS Lead",
        "team_id": "0b744987-e987-48ac-999c-2e6ec3a5335e",
        "team_name": "Full Stack",
        "expected_days": 0,
        "submitted": 0,
        "late": 0,
        "missing": 0,
        "on_leave": 0,
        "holidays": 0,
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
        "key": "6f899863-d212-43f4-a261-79d91cb4cdca",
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
            "id": "441e5e7e-550d-4733-912e-a2bb410514e8",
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
      "notification_id": "d5824f4c-e2dc-4f0b-92c9-f14bf2d7b689",
      "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
      "title": "TSK-0000011 is ready for your verification",
      "message": "John: Please verify with the June invoices",
      "related_entity_type": "task",
      "related_entity_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
      "status": "Unread",
      "created_at": "2026-12-23T03:13:27.287Z",
      "read_at": null
    },
    {
      "notification_id": "239393d0-80c2-457f-9180-ab0fe58959d4",
      "employee_id": "2edd9ba0-60d9-4a3d-924c-77d82530c380",
      "title": "TSK-0000011 escalated by Sam",
      "message": "\"Coke invoice export\": The client is waiting for this export",
      "related_entity_type": "task",
      "related_entity_id": "2fe17fd6-1649-457b-8766-59bd84b01387",
      "status": "Unread",
      "created_at": "2026-12-23T03:13:27.248Z",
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
