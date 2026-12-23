# TEMA NEXUS – request and response examples

Recorded from the running API (`npm run docs:examples`), with test data. Long lists are cut to two rows.
All calls need `Authorization: Bearer <accessToken>`.

## PUT /employees/{id}/scrum-teams

`PUT /api/v1/employees/0fa45642-03d3-4db3-9bae-f5612bba79bf/scrum-teams`

Request

```json
{
  "team_ids": [
    "01fdd7cc-0842-4569-ad27-77dd902dc795"
  ]
}
```

Response 200

```json
{
  "data": {
    "employee_id": "0fa45642-03d3-4db3-9bae-f5612bba79bf",
    "has_scrum_master_role": true,
    "teams": [
      {
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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
  "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
  "project_id": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
  "assigned_to": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
  "reviewer_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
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
    "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
    "task_number": "TSK-0000168",
    "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
    "project_id": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
    "task_title": "Coke invoice export",
    "task_description": "Invoices from X3 must reach the portal",
    "task_category": "Other",
    "created_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "assigned_to": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "assigned_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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
    "created_at": "2026-12-23T09:56:04.414Z",
    "updated_at": "2026-12-23T09:56:04.414Z",
    "deleted_at": null,
    "reviewer_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
    "planning": {
      "estimated_hours": 16,
      "remaining_hours": null,
      "expected_completion_date": null,
      "next_action": null,
      "updated_at": "2026-12-23T09:56:04.424Z"
    },
    "client": {
      "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
      "client_code": "COKE",
      "client_name": "Coke"
    },
    "project": {
      "project_id": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
      "project_code": "COKE-ERP",
      "project_name": "Coke ERP"
    },
    "team": {
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
      "team_name": "Full Stack"
    },
    "creator": {
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "assignee": {
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "reviewer": {
      "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
      "employee_name": "FS Lead",
      "employee_code": "T0005",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "_count": {
      "task_dependencies": 0,
      "issues": 0,
      "task_attachments": 0,
      "task_updates": 0,
      "task_comments": 0
    },
    "assigner": {
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "0a767a4d-f927-4677-8cac-52d4cbd95e2f",
        "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
        "assigned_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "assigned_at": "2026-12-23T09:56:04.417Z",
        "unassigned_at": null,
        "assignment_note": null,
        "employee": {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
        },
        "assigner": {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
        },
        "team": {
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
          "team_name": "Full Stack",
          "roles": [
            "owner"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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
      "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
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
    "submission_id": "a721f447-7af3-4750-8ac9-e90122af403e",
    "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "submission_date": "2026-12-22T00:00:00.000Z",
    "completed_work": "Export mapping finished",
    "work_in_progress": null,
    "new_tasks": null,
    "blockers": null,
    "dependencies": null,
    "plan_for_tomorrow": "Test with real invoices",
    "submitted_at": "2026-12-23T09:56:04.468Z",
    "updated_at": "2026-12-23T09:56:04.469Z",
    "first_submitted_at": "2026-12-23T09:56:04.468Z",
    "employee": {
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
      "team": {
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
        "team_name": "Full Stack"
      }
    },
    "task_updates": [
      {
        "task_update_id": "3515d6d3-3255-4e04-bea8-1803039ab271",
        "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "update_text": "Mapping of invoice header and lines",
        "progress_percentage": 40,
        "hours_spent": 5,
        "update_source": "Manual",
        "created_at": "2026-12-23T09:56:04.476Z",
        "work_date": "2026-12-22T00:00:00.000Z",
        "entry_type": "WorkLog",
        "blockers": "VPN is slow",
        "next_action": "Test import",
        "submission_id": "a721f447-7af3-4750-8ac9-e90122af403e",
        "client_entry_id": null,
        "updated_at": null,
        "updated_by": null,
        "deleted_at": null,
        "deleted_by": null,
        "employee": {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
        },
        "corrector": null,
        "task": {
          "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
          "task_number": "TSK-0000168",
          "task_title": "Coke invoice export",
          "status": "Assigned",
          "client": {
            "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
            "client_code": "COKE",
            "client_name": "Coke"
          },
          "project": {
            "project_id": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
            "project_code": "COKE-ERP",
            "project_name": "Coke ERP"
          },
          "team": {
            "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
            "team_name": "Full Stack"
          }
        },
        "planning": {
          "estimated_hours": 16,
          "remaining_hours": null,
          "expected_completion_date": null,
          "next_action": "Test import",
          "updated_at": "2026-12-23T09:56:04.465Z"
        }
      }
    ],
    "day_entries": [
      {
        "task_update_id": "3515d6d3-3255-4e04-bea8-1803039ab271",
        "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "update_text": "Mapping of invoice header and lines",
        "progress_percentage": 40,
        "hours_spent": 5,
        "update_source": "Manual",
        "created_at": "2026-12-23T09:56:04.476Z",
        "work_date": "2026-12-22T00:00:00.000Z",
        "entry_type": "WorkLog",
        "blockers": "VPN is slow",
        "next_action": "Test import",
        "submission_id": "a721f447-7af3-4750-8ac9-e90122af403e",
        "client_entry_id": null,
        "updated_at": null,
        "updated_by": null,
        "deleted_at": null,
        "deleted_by": null,
        "employee": {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
        },
        "corrector": null,
        "task": {
          "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
          "task_number": "TSK-0000168",
          "task_title": "Coke invoice export",
          "status": "In_Progress",
          "client": {
            "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
            "client_code": "COKE",
            "client_name": "Coke"
          },
          "project": {
            "project_id": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
            "project_code": "COKE-ERP",
            "project_name": "Coke ERP"
          },
          "team": {
            "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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

`POST /api/v1/tasks/97fff2d6-5dac-4b4c-869a-f8f21b69106c/updates`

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
    "task_update_id": "84c91b23-7fb7-4e8b-bec2-6ec749551683",
    "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
    "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "update_text": "Tested with 20 invoices",
    "progress_percentage": 60,
    "hours_spent": 3,
    "update_source": "Manual",
    "created_at": "2026-12-23T09:56:04.504Z",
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
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "corrector": null,
    "task": {
      "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
      "task_number": "TSK-0000168",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "client": {
        "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "project": {
        "project_id": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
        "project_code": "COKE-ERP",
        "project_name": "Coke ERP"
      },
      "team": {
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
        "team_name": "Full Stack"
      }
    },
    "planning": {
      "estimated_hours": 16,
      "remaining_hours": 6,
      "expected_completion_date": null,
      "next_action": "Handle credit notes",
      "updated_at": "2026-12-23T09:56:04.498Z"
    }
  }
}
```

## PATCH /tasks/{id}/updates/{updateId}

`PATCH /api/v1/tasks/97fff2d6-5dac-4b4c-869a-f8f21b69106c/updates/84c91b23-7fb7-4e8b-bec2-6ec749551683`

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
    "task_update_id": "84c91b23-7fb7-4e8b-bec2-6ec749551683",
    "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
    "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "update_text": "Tested with 20 invoices",
    "progress_percentage": 60,
    "hours_spent": 2.5,
    "update_source": "Manual",
    "created_at": "2026-12-23T09:56:04.504Z",
    "work_date": "2026-12-23T00:00:00.000Z",
    "entry_type": "WorkLog",
    "blockers": null,
    "next_action": "Handle credit notes",
    "submission_id": null,
    "client_entry_id": "6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21",
    "updated_at": "2026-12-23T09:56:04.524Z",
    "updated_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "deleted_at": null,
    "deleted_by": null,
    "employee": {
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "corrector": {
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "task": {
      "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
      "task_number": "TSK-0000168",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "client": {
        "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "project": {
        "project_id": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
        "project_code": "COKE-ERP",
        "project_name": "Coke ERP"
      },
      "team": {
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
        "team_name": "Full Stack"
      }
    }
  }
}
```

## GET /tasks/{id}/updates

`GET /api/v1/tasks/97fff2d6-5dac-4b4c-869a-f8f21b69106c/updates`

Response 200

```json
{
  "data": [
    {
      "task_update_id": "84c91b23-7fb7-4e8b-bec2-6ec749551683",
      "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "update_text": "Tested with 20 invoices",
      "progress_percentage": 60,
      "hours_spent": 2.5,
      "update_source": "Manual",
      "created_at": "2026-12-23T09:56:04.504Z",
      "work_date": "2026-12-23T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": null,
      "next_action": "Handle credit notes",
      "submission_id": null,
      "client_entry_id": "6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21",
      "updated_at": "2026-12-23T09:56:04.524Z",
      "updated_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "corrector": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      }
    },
    {
      "task_update_id": "3515d6d3-3255-4e04-bea8-1803039ab271",
      "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "update_text": "Mapping of invoice header and lines",
      "progress_percentage": 40,
      "hours_spent": 5,
      "update_source": "Manual",
      "created_at": "2026-12-23T09:56:04.476Z",
      "work_date": "2026-12-22T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": "VPN is slow",
      "next_action": "Test import",
      "submission_id": "a721f447-7af3-4750-8ac9-e90122af403e",
      "client_entry_id": null,
      "updated_at": null,
      "updated_by": null,
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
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

`GET /api/v1/tasks/97fff2d6-5dac-4b4c-869a-f8f21b69106c/updates/84c91b23-7fb7-4e8b-bec2-6ec749551683/history`

Response 200

```json
{
  "data": {
    "entry": {
      "task_update_id": "84c91b23-7fb7-4e8b-bec2-6ec749551683",
      "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "update_text": "Tested with 20 invoices",
      "progress_percentage": 60,
      "hours_spent": 2.5,
      "update_source": "Manual",
      "created_at": "2026-12-23T09:56:04.504Z",
      "work_date": "2026-12-23T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": null,
      "next_action": "Handle credit notes",
      "submission_id": null,
      "client_entry_id": "6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21",
      "updated_at": "2026-12-23T09:56:04.524Z",
      "updated_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "corrector": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "task": {
        "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
        "task_number": "TSK-0000168",
        "task_title": "Coke invoice export",
        "status": "In_Progress",
        "client": {
          "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
          "client_code": "COKE",
          "client_name": "Coke"
        },
        "project": {
          "project_id": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
          "project_code": "COKE-ERP",
          "project_name": "Coke ERP"
        },
        "team": {
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
          "team_name": "Full Stack"
        }
      }
    },
    "corrections": [
      {
        "audit_log_id": "337aef70-a1b6-446d-b8b4-94548829f7ef",
        "action": "WORK_LOG_CORRECT",
        "old_values": {
          "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
          "hours_spent": 3
        },
        "new_values": {
          "reason": "Lunch counted by mistake",
          "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
          "hours_spent": 2.5
        },
        "occurred_at": "2026-12-23T09:56:04.528Z",
        "actor": {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
        }
      }
    ]
  }
}
```

## GET /work-logs

`GET /api/v1/work-logs?from=2026-12-22&to=2026-12-23&team_id=01fdd7cc-0842-4569-ad27-77dd902dc795`

Response 200

```json
{
  "data": [
    {
      "task_update_id": "84c91b23-7fb7-4e8b-bec2-6ec749551683",
      "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "update_text": "Tested with 20 invoices",
      "progress_percentage": 60,
      "hours_spent": 2.5,
      "update_source": "Manual",
      "created_at": "2026-12-23T09:56:04.504Z",
      "work_date": "2026-12-23T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": null,
      "next_action": "Handle credit notes",
      "submission_id": null,
      "client_entry_id": "6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21",
      "updated_at": "2026-12-23T09:56:04.524Z",
      "updated_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "corrector": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "task": {
        "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
        "task_number": "TSK-0000168",
        "task_title": "Coke invoice export",
        "status": "In_Progress",
        "client": {
          "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
          "client_code": "COKE",
          "client_name": "Coke"
        },
        "project": {
          "project_id": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
          "project_code": "COKE-ERP",
          "project_name": "Coke ERP"
        },
        "team": {
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
          "team_name": "Full Stack"
        }
      }
    },
    {
      "task_update_id": "3515d6d3-3255-4e04-bea8-1803039ab271",
      "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "update_text": "Mapping of invoice header and lines",
      "progress_percentage": 40,
      "hours_spent": 5,
      "update_source": "Manual",
      "created_at": "2026-12-23T09:56:04.476Z",
      "work_date": "2026-12-22T00:00:00.000Z",
      "entry_type": "WorkLog",
      "blockers": "VPN is slow",
      "next_action": "Test import",
      "submission_id": "a721f447-7af3-4750-8ac9-e90122af403e",
      "client_entry_id": null,
      "updated_at": null,
      "updated_by": null,
      "deleted_at": null,
      "deleted_by": null,
      "employee": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "corrector": null,
      "task": {
        "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
        "task_number": "TSK-0000168",
        "task_title": "Coke invoice export",
        "status": "In_Progress",
        "client": {
          "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
          "client_code": "COKE",
          "client_name": "Coke"
        },
        "project": {
          "project_id": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
          "project_code": "COKE-ERP",
          "project_name": "Coke ERP"
        },
        "team": {
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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
        "key": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
        "label": "Coke ERP",
        "hours": 7.5,
        "entries": 2,
        "entries_without_hours": 0,
        "tasks": 1,
        "employees": 1,
        "days": 2,
        "drilldown": {
          "entries": "/work-logs?project_id=3e1807d5-b3bc-47c6-8593-5ef0a7ea223a&from=2026-12-22&to=2026-12-23"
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

`POST /api/v1/tasks/97fff2d6-5dac-4b4c-869a-f8f21b69106c/dependencies`

Request

```json
{
  "dependency_team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
  "dependency_description": "Enable the invoice endpoint in X3",
  "reason": "Only the X3 team has access",
  "due_date": "2026-12-26"
}
```

Response 201

```json
{
  "data": {
    "dependency_id": "b3cdf264-131a-45ab-949b-2c3bac99e203",
    "main_task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
    "dependency_team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
    "allocated_employee_id": null,
    "dependency_description": "Enable the invoice endpoint in X3",
    "status": "Assigned",
    "assigned_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "assigned_at": "2026-12-23T09:56:04.588Z",
    "due_date": "2026-12-26T00:00:00.000Z",
    "completed_at": null,
    "created_at": "2026-12-23T09:56:04.588Z",
    "updated_at": "2026-12-23T09:56:04.588Z",
    "reason": "Only the X3 team has access",
    "acknowledged_at": null,
    "acknowledged_by": null,
    "main_task": {
      "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
      "task_number": "TSK-0000168",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "priority": "High",
      "due_date": "2026-12-22T00:00:00.000Z",
      "created_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "assigned_to": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "client": {
        "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "team": {
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
        "team_name": "Full Stack"
      }
    },
    "allocated_employee": null,
    "assigner": {
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "acknowledger": null,
    "dependency_team": {
      "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
      "team_name": "X3",
      "team_lead_employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1"
    },
    "is_overdue": false,
    "awaiting_allocation": true,
    "requires_lead_acceptance": false
  }
}
```

## POST /dependencies/{id}/status

`POST /api/v1/dependencies/b3cdf264-131a-45ab-949b-2c3bac99e203/status`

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
    "dependency_id": "b3cdf264-131a-45ab-949b-2c3bac99e203",
    "main_task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
    "dependency_team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
    "allocated_employee_id": null,
    "dependency_description": "Enable the invoice endpoint in X3",
    "status": "Acknowledged",
    "assigned_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "assigned_at": "2026-12-23T09:56:04.588Z",
    "due_date": "2026-12-26T00:00:00.000Z",
    "completed_at": null,
    "created_at": "2026-12-23T09:56:04.588Z",
    "updated_at": "2026-12-23T09:56:04.612Z",
    "reason": "Only the X3 team has access",
    "acknowledged_at": "2026-12-23T09:56:04.612Z",
    "acknowledged_by": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
    "main_task": {
      "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
      "task_number": "TSK-0000168",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "priority": "High",
      "due_date": "2026-12-22T00:00:00.000Z",
      "created_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "assigned_to": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "client": {
        "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "team": {
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
        "team_name": "Full Stack"
      }
    },
    "allocated_employee": null,
    "assigner": {
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "acknowledger": {
      "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
      "employee_name": "X3 Lead",
      "employee_code": "T0006",
      "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
    },
    "dependency_team": {
      "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
      "team_name": "X3",
      "team_lead_employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1"
    },
    "is_overdue": false,
    "awaiting_allocation": true
  }
}
```

## POST /dependencies/{id}/accept

`POST /api/v1/dependencies/b3cdf264-131a-45ab-949b-2c3bac99e203/accept`

Request

```json
{
  "allocated_employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37"
}
```

Response 200

```json
{
  "data": {
    "dependency_id": "b3cdf264-131a-45ab-949b-2c3bac99e203",
    "main_task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
    "dependency_team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
    "allocated_employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
    "dependency_description": "Enable the invoice endpoint in X3",
    "status": "Acknowledged",
    "assigned_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "assigned_at": "2026-12-23T09:56:04.588Z",
    "due_date": "2026-12-26T00:00:00.000Z",
    "completed_at": null,
    "created_at": "2026-12-23T09:56:04.588Z",
    "updated_at": "2026-12-23T09:56:04.632Z",
    "reason": "Only the X3 team has access",
    "acknowledged_at": "2026-12-23T09:56:04.612Z",
    "acknowledged_by": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
    "main_task": {
      "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
      "task_number": "TSK-0000168",
      "task_title": "Coke invoice export",
      "status": "In_Progress",
      "priority": "High",
      "due_date": "2026-12-22T00:00:00.000Z",
      "created_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "assigned_to": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "client": {
        "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "team": {
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
        "team_name": "Full Stack"
      }
    },
    "allocated_employee": {
      "employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
      "employee_name": "Paul",
      "employee_code": "T0008",
      "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
    },
    "assigner": {
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "acknowledger": {
      "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
      "employee_name": "X3 Lead",
      "employee_code": "T0006",
      "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
    },
    "dependency_team": {
      "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
      "team_name": "X3",
      "team_lead_employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1"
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
      "dependency_id": "b3cdf264-131a-45ab-949b-2c3bac99e203",
      "main_task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
      "dependency_team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
      "allocated_employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
      "dependency_description": "Enable the invoice endpoint in X3",
      "status": "Acknowledged",
      "assigned_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "assigned_at": "2026-12-23T09:56:04.588Z",
      "due_date": "2026-12-26T00:00:00.000Z",
      "completed_at": null,
      "created_at": "2026-12-23T09:56:04.588Z",
      "updated_at": "2026-12-23T09:56:04.632Z",
      "reason": "Only the X3 team has access",
      "acknowledged_at": "2026-12-23T09:56:04.612Z",
      "acknowledged_by": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
      "main_task": {
        "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
        "task_number": "TSK-0000168",
        "task_title": "Coke invoice export",
        "status": "In_Progress",
        "priority": "High",
        "due_date": "2026-12-22T00:00:00.000Z",
        "created_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "assigned_to": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "client": {
          "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
          "client_code": "COKE",
          "client_name": "Coke"
        },
        "team": {
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
          "team_name": "Full Stack"
        }
      },
      "allocated_employee": {
        "employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
        "employee_name": "Paul",
        "employee_code": "T0008",
        "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
      },
      "assigner": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "acknowledger": {
        "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
      },
      "dependency_team": {
        "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
        "team_name": "X3",
        "team_lead_employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1"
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

`POST /api/v1/tasks/97fff2d6-5dac-4b4c-869a-f8f21b69106c/comments`

Request

```json
{
  "comment_text": "Can you check the VAT rounding?",
  "mentions": [
    "238749fa-0646-4eff-bfb1-f38ba0f944dc"
  ]
}
```

Response 201

```json
{
  "data": {
    "comment_id": "40c591ce-d324-48d2-afaf-4276afcfb589",
    "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
    "parent_comment_id": null,
    "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "comment_text": "Can you check the VAT rounding?",
    "created_at": "2026-12-23T09:56:04.661Z",
    "edited_at": null,
    "deleted_at": null,
    "author": {
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "is_deleted": false,
    "is_edited": false,
    "mentions": [
      {
        "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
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

`GET /api/v1/tasks/97fff2d6-5dac-4b4c-869a-f8f21b69106c/comments`

Response 200

```json
{
  "data": [
    {
      "comment_id": "40c591ce-d324-48d2-afaf-4276afcfb589",
      "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
      "parent_comment_id": null,
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "comment_text": "Can you check the VAT rounding?",
      "created_at": "2026-12-23T09:56:04.661Z",
      "edited_at": null,
      "deleted_at": null,
      "author": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "is_deleted": false,
      "is_edited": false,
      "mentions": [
        {
          "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
        }
      ],
      "permissions": {
        "can_edit": true,
        "can_delete": true
      },
      "replies": [
        {
          "comment_id": "7ee203f6-ce58-4efe-80bf-b20e379cf0a6",
          "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
          "parent_comment_id": "40c591ce-d324-48d2-afaf-4276afcfb589",
          "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
          "comment_text": "Looks right to me",
          "created_at": "2026-12-23T09:56:04.675Z",
          "edited_at": null,
          "deleted_at": null,
          "author": {
            "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
            "employee_name": "FS Lead",
            "employee_code": "T0005",
            "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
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

`GET /api/v1/tasks/97fff2d6-5dac-4b4c-869a-f8f21b69106c/mentionable?q=lead`

Response 200

```json
{
  "data": [
    {
      "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
      "employee_name": "FS Lead",
      "employee_code": "T0005",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
      "team": {
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
        "team_name": "Full Stack"
      }
    },
    {
      "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
      "employee_name": "X3 Lead",
      "employee_code": "T0006",
      "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
      "team": {
        "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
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

`POST /api/v1/tasks/d1e53e59-ee45-428e-b1b7-51fdbdae82c7/claim`

Response 200

```json
{
  "data": {
    "task_id": "d1e53e59-ee45-428e-b1b7-51fdbdae82c7",
    "task_number": "TSK-0000169",
    "client_id": null,
    "project_id": null,
    "task_title": "Update the user guide",
    "task_description": null,
    "task_category": "Other",
    "created_by": "3f4a474a-623d-467b-bff6-c57addf7bdda",
    "assigned_to": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "assigned_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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
    "created_at": "2026-12-23T09:56:04.446Z",
    "updated_at": "2026-12-23T09:56:04.759Z",
    "deleted_at": null,
    "reviewer_id": null,
    "planning": null,
    "client": null,
    "project": null,
    "team": {
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
      "team_name": "Full Stack"
    },
    "creator": {
      "employee_id": "3f4a474a-623d-467b-bff6-c57addf7bdda",
      "employee_name": "Manager",
      "employee_code": "T0003",
      "team_id": null
    },
    "assignee": {
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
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
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "9129810d-41ed-4ce1-9b31-d1fa52fea1fc",
        "task_id": "d1e53e59-ee45-428e-b1b7-51fdbdae82c7",
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
        "assigned_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "assigned_at": "2026-12-23T09:56:04.764Z",
        "unassigned_at": null,
        "assignment_note": "Claimed from the team queue",
        "employee": {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
        },
        "assigner": {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
        },
        "team": {
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
          "team_name": "Full Stack",
          "roles": [
            "owner"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "3f4a474a-623d-467b-bff6-c57addf7bdda",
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

`POST /api/v1/tasks/d1e53e59-ee45-428e-b1b7-51fdbdae82c7/transfer`

Request

```json
{
  "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
  "reason": "The guide is about X3 screens",
  "assigned_to": "e31185df-b3ea-4d27-b360-970f6be7ac37"
}
```

Response 200

```json
{
  "data": {
    "task_id": "d1e53e59-ee45-428e-b1b7-51fdbdae82c7",
    "task_number": "TSK-0000169",
    "client_id": null,
    "project_id": null,
    "task_title": "Update the user guide",
    "task_description": null,
    "task_category": "Other",
    "created_by": "3f4a474a-623d-467b-bff6-c57addf7bdda",
    "assigned_to": "e31185df-b3ea-4d27-b360-970f6be7ac37",
    "assigned_by": "3f4a474a-623d-467b-bff6-c57addf7bdda",
    "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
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
    "created_at": "2026-12-23T09:56:04.446Z",
    "updated_at": "2026-12-23T09:56:04.791Z",
    "deleted_at": null,
    "reviewer_id": null,
    "planning": null,
    "client": null,
    "project": null,
    "team": {
      "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
      "team_name": "X3"
    },
    "creator": {
      "employee_id": "3f4a474a-623d-467b-bff6-c57addf7bdda",
      "employee_name": "Manager",
      "employee_code": "T0003",
      "team_id": null
    },
    "assignee": {
      "employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
      "employee_name": "Paul",
      "employee_code": "T0008",
      "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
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
      "employee_id": "3f4a474a-623d-467b-bff6-c57addf7bdda",
      "employee_name": "Manager",
      "employee_code": "T0003",
      "team_id": null
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "0729b478-b0f9-46cf-b0cc-29f15cae7557",
        "task_id": "d1e53e59-ee45-428e-b1b7-51fdbdae82c7",
        "employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
        "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
        "assigned_by": "3f4a474a-623d-467b-bff6-c57addf7bdda",
        "assigned_at": "2026-12-23T09:56:04.797Z",
        "unassigned_at": null,
        "assignment_note": "Transfer: The guide is about X3 screens",
        "employee": {
          "employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
        },
        "assigner": {
          "employee_id": "3f4a474a-623d-467b-bff6-c57addf7bdda",
          "employee_name": "Manager",
          "employee_code": "T0003",
          "team_id": null
        },
        "team": {
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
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
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
          "team_name": "X3",
          "roles": [
            "owner"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "3f4a474a-623d-467b-bff6-c57addf7bdda",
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

`GET /api/v1/tasks/d1e53e59-ee45-428e-b1b7-51fdbdae82c7/transfers`

Response 200

```json
{
  "data": [
    {
      "transfer_id": "b8913b4a-a7f6-4d51-94e8-3f5b8153310b",
      "task_id": "d1e53e59-ee45-428e-b1b7-51fdbdae82c7",
      "from_team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
      "to_team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
      "from_employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "to_employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
      "reason": "The guide is about X3 screens",
      "transferred_by": "3f4a474a-623d-467b-bff6-c57addf7bdda",
      "transferred_at": "2026-12-23T09:56:04.798Z",
      "from_team": {
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
        "team_name": "Full Stack"
      },
      "to_team": {
        "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
        "team_name": "X3"
      },
      "from_employee": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "to_employee": {
        "employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
        "employee_name": "Paul",
        "employee_code": "T0008",
        "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
      },
      "transferrer": {
        "employee_id": "3f4a474a-623d-467b-bff6-c57addf7bdda",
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
  "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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
          "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
        },
        "title": "Reminder: daily update for 2026-12-23",
        "message": "Please close your day before 19:00\n\nYour daily update has not been submitted yet."
      },
      {
        "employee": {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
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
      "reminder_id": "cb34b85c-3a8a-4e67-a600-e209b2c1568f",
      "reminder_type": "daily_update",
      "recipient_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
      "entity_type": "daily_submission",
      "entity_id": null,
      "reminder_date": "2026-12-23T00:00:00.000Z",
      "message": "Please close your day before 19:00\n\nYour daily update has not been submitted yet.",
      "sent_by": "0fa45642-03d3-4db3-9bae-f5612bba79bf",
      "sent_at": "2026-12-23T09:56:04.857Z",
      "recipient": {
        "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "sender": {
        "employee_id": "0fa45642-03d3-4db3-9bae-f5612bba79bf",
        "employee_name": "Sam",
        "employee_code": null,
        "team_id": null
      }
    },
    {
      "reminder_id": "f3806a89-b478-4cdb-94f3-b80c092fc757",
      "reminder_type": "daily_update",
      "recipient_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "entity_type": "daily_submission",
      "entity_id": null,
      "reminder_date": "2026-12-23T00:00:00.000Z",
      "message": "Please close your day before 19:00\n\nYou have logged work but not submitted your day yet.",
      "sent_by": "0fa45642-03d3-4db3-9bae-f5612bba79bf",
      "sent_at": "2026-12-23T09:56:04.857Z",
      "recipient": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "sender": {
        "employee_id": "0fa45642-03d3-4db3-9bae-f5612bba79bf",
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

`POST /api/v1/tasks/97fff2d6-5dac-4b4c-869a-f8f21b69106c/escalate`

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
    "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
    "task_number": "TSK-0000168",
    "notified": [
      {
        "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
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
  "employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
  "date_from": "2026-12-28",
  "date_to": "2026-12-30",
  "title": "Annual leave"
}
```

Response 201

```json
{
  "data": {
    "calendar_id": "cb3d6f43-941a-4ab2-89bb-8c1bad618d9b",
    "entry_type": "Leave",
    "employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
    "date_from": "2026-12-28T00:00:00.000Z",
    "date_to": "2026-12-30T00:00:00.000Z",
    "title": "Annual leave",
    "created_by": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
    "created_at": "2026-12-23T09:56:04.894Z",
    "employee": {
      "employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
      "employee_name": "Paul",
      "employee_code": "T0008",
      "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
    },
    "creator": {
      "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
      "employee_name": "X3 Lead",
      "employee_code": "T0006",
      "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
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
      "calendar_id": "cb3d6f43-941a-4ab2-89bb-8c1bad618d9b",
      "entry_type": "Leave",
      "employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
      "date_from": "2026-12-28T00:00:00.000Z",
      "date_to": "2026-12-30T00:00:00.000Z",
      "title": "Annual leave",
      "created_by": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
      "created_at": "2026-12-23T09:56:04.894Z",
      "employee": {
        "employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
        "employee_name": "Paul",
        "employee_code": "T0008",
        "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
      },
      "creator": {
        "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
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

`POST /api/v1/tasks/97fff2d6-5dac-4b4c-869a-f8f21b69106c/status`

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
    "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
    "task_number": "TSK-0000168",
    "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
    "project_id": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
    "task_title": "Coke invoice export",
    "task_description": "Invoices from X3 must reach the portal",
    "task_category": "Other",
    "created_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "assigned_to": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "assigned_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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
    "created_at": "2026-12-23T09:56:04.414Z",
    "updated_at": "2026-12-23T09:56:04.909Z",
    "deleted_at": null,
    "reviewer_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
    "planning": {
      "estimated_hours": 16,
      "remaining_hours": 6,
      "expected_completion_date": null,
      "next_action": "Handle credit notes",
      "updated_at": "2026-12-23T09:56:04.498Z"
    },
    "client": {
      "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
      "client_code": "COKE",
      "client_name": "Coke"
    },
    "project": {
      "project_id": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
      "project_code": "COKE-ERP",
      "project_name": "Coke ERP"
    },
    "team": {
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
      "team_name": "Full Stack"
    },
    "creator": {
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "assignee": {
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "reviewer": {
      "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
      "employee_name": "FS Lead",
      "employee_code": "T0005",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "_count": {
      "task_dependencies": 1,
      "issues": 0,
      "task_attachments": 0,
      "task_updates": 5,
      "task_comments": 2
    },
    "assigner": {
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "0a767a4d-f927-4677-8cac-52d4cbd95e2f",
        "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
        "assigned_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "assigned_at": "2026-12-23T09:56:04.417Z",
        "unassigned_at": null,
        "assignment_note": null,
        "employee": {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
        },
        "assigner": {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
        },
        "team": {
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
          "team_name": "Full Stack"
        }
      }
    ],
    "task_dependencies": [
      {
        "dependency_id": "b3cdf264-131a-45ab-949b-2c3bac99e203",
        "main_task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
        "dependency_team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
        "allocated_employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
        "dependency_description": "Enable the invoice endpoint in X3",
        "status": "Acknowledged",
        "assigned_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "assigned_at": "2026-12-23T09:56:04.588Z",
        "due_date": "2026-12-26T00:00:00.000Z",
        "completed_at": null,
        "created_at": "2026-12-23T09:56:04.588Z",
        "updated_at": "2026-12-23T09:56:04.632Z",
        "reason": "Only the X3 team has access",
        "acknowledged_at": "2026-12-23T09:56:04.612Z",
        "acknowledged_by": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
        "allocated_employee": {
          "employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
        },
        "assigner": {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
        },
        "dependency_team": {
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
          "team_name": "X3",
          "team_lead_employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1"
        }
      }
    ],
    "issues": [],
    "task_attachments": [],
    "is_overdue": true,
    "completed_at": null,
    "overdue_days": 1,
    "latest_update": {
      "task_update_id": "6e7a1487-cdab-4924-9172-36c6a73716e5",
      "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
      "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
      "update_text": "Dependency on X3 allocated to Paul",
      "progress_percentage": null,
      "hours_spent": null,
      "update_source": "Manual",
      "created_at": "2026-12-23T09:56:04.641Z",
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
        "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
      }
    },
    "days_since_last_update": 0,
    "expected_completion_date": "2026-12-22T00:00:00.000Z",
    "recent_updates": [
      {
        "task_update_id": "6e7a1487-cdab-4924-9172-36c6a73716e5",
        "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
        "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
        "update_text": "Dependency on X3 allocated to Paul",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "created_at": "2026-12-23T09:56:04.641Z",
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
          "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
        }
      },
      {
        "task_update_id": "9d094a41-0470-4514-a6db-ae2764735ad3",
        "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
        "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
        "update_text": "Dependency on X3: Assigned → Acknowledged",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "created_at": "2026-12-23T09:56:04.616Z",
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
          "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
        }
      }
    ],
    "participants": {
      "teams": [
        {
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
          "team_name": "Full Stack",
          "roles": [
            "owner"
          ]
        },
        {
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
          "team_name": "X3",
          "roles": [
            "dependency"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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

`GET /api/v1/tasks/97fff2d6-5dac-4b4c-869a-f8f21b69106c`

Response 200

```json
{
  "data": {
    "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
    "task_number": "TSK-0000168",
    "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
    "project_id": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
    "task_title": "Coke invoice export",
    "task_description": "Invoices from X3 must reach the portal",
    "task_category": "Other",
    "created_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "assigned_to": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "assigned_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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
    "created_at": "2026-12-23T09:56:04.414Z",
    "updated_at": "2026-12-23T09:56:04.909Z",
    "deleted_at": null,
    "reviewer_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
    "planning": {
      "estimated_hours": 16,
      "remaining_hours": 6,
      "expected_completion_date": null,
      "next_action": "Handle credit notes",
      "updated_at": "2026-12-23T09:56:04.498Z"
    },
    "client": {
      "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
      "client_code": "COKE",
      "client_name": "Coke"
    },
    "project": {
      "project_id": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
      "project_code": "COKE-ERP",
      "project_name": "Coke ERP"
    },
    "team": {
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
      "team_name": "Full Stack"
    },
    "creator": {
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "assignee": {
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "reviewer": {
      "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
      "employee_name": "FS Lead",
      "employee_code": "T0005",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "_count": {
      "task_dependencies": 1,
      "issues": 0,
      "task_attachments": 0,
      "task_updates": 5,
      "task_comments": 2
    },
    "assigner": {
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "tester": null,
    "closer": null,
    "task_assignments": [
      {
        "task_assignment_id": "0a767a4d-f927-4677-8cac-52d4cbd95e2f",
        "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
        "assigned_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "assigned_at": "2026-12-23T09:56:04.417Z",
        "unassigned_at": null,
        "assignment_note": null,
        "employee": {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
        },
        "assigner": {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
        },
        "team": {
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
          "team_name": "Full Stack"
        }
      }
    ],
    "task_dependencies": [
      {
        "dependency_id": "b3cdf264-131a-45ab-949b-2c3bac99e203",
        "main_task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
        "dependency_team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
        "allocated_employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
        "dependency_description": "Enable the invoice endpoint in X3",
        "status": "Acknowledged",
        "assigned_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "assigned_at": "2026-12-23T09:56:04.588Z",
        "due_date": "2026-12-26T00:00:00.000Z",
        "completed_at": null,
        "created_at": "2026-12-23T09:56:04.588Z",
        "updated_at": "2026-12-23T09:56:04.632Z",
        "reason": "Only the X3 team has access",
        "acknowledged_at": "2026-12-23T09:56:04.612Z",
        "acknowledged_by": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
        "allocated_employee": {
          "employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
        },
        "assigner": {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
        },
        "dependency_team": {
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
          "team_name": "X3",
          "team_lead_employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1"
        }
      }
    ],
    "issues": [],
    "task_attachments": [],
    "is_overdue": true,
    "completed_at": null,
    "overdue_days": 1,
    "latest_update": {
      "task_update_id": "6e7a1487-cdab-4924-9172-36c6a73716e5",
      "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
      "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
      "update_text": "Dependency on X3 allocated to Paul",
      "progress_percentage": null,
      "hours_spent": null,
      "update_source": "Manual",
      "created_at": "2026-12-23T09:56:04.641Z",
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
        "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
      }
    },
    "days_since_last_update": 0,
    "expected_completion_date": "2026-12-22T00:00:00.000Z",
    "recent_updates": [
      {
        "task_update_id": "6e7a1487-cdab-4924-9172-36c6a73716e5",
        "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
        "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
        "update_text": "Dependency on X3 allocated to Paul",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "created_at": "2026-12-23T09:56:04.641Z",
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
          "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
        }
      },
      {
        "task_update_id": "9d094a41-0470-4514-a6db-ae2764735ad3",
        "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
        "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
        "update_text": "Dependency on X3: Assigned → Acknowledged",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "created_at": "2026-12-23T09:56:04.616Z",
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
          "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
        }
      }
    ],
    "participants": {
      "teams": [
        {
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
          "team_name": "Full Stack",
          "roles": [
            "owner"
          ]
        },
        {
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
          "team_name": "X3",
          "roles": [
            "dependency"
          ]
        }
      ],
      "employees": [
        {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
          "roles": [
            "owner"
          ]
        },
        {
          "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
          "employee_name": "FS Lead",
          "employee_code": "T0005",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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
      "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
      "task_number": "TSK-0000168",
      "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
      "project_id": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
      "task_title": "Coke invoice export",
      "task_description": "Invoices from X3 must reach the portal",
      "task_category": "Other",
      "created_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "assigned_to": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "assigned_by": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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
      "created_at": "2026-12-23T09:56:04.414Z",
      "updated_at": "2026-12-23T09:56:04.909Z",
      "deleted_at": null,
      "reviewer_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
      "planning": {
        "estimated_hours": 16,
        "remaining_hours": 6,
        "expected_completion_date": null,
        "next_action": "Handle credit notes",
        "updated_at": "2026-12-23T09:56:04.498Z"
      },
      "client": {
        "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
        "client_code": "COKE",
        "client_name": "Coke"
      },
      "project": {
        "project_id": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
        "project_code": "COKE-ERP",
        "project_name": "Coke ERP"
      },
      "team": {
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
        "team_name": "Full Stack"
      },
      "creator": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "assignee": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "reviewer": {
        "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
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
        "task_update_id": "6e7a1487-cdab-4924-9172-36c6a73716e5",
        "update_text": "Dependency on X3 allocated to Paul",
        "progress_percentage": null,
        "hours_spent": null,
        "update_source": "Manual",
        "work_date": "2026-12-23T00:00:00.000Z",
        "created_at": "2026-12-23T09:56:04.641Z",
        "employee": {
          "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
          "employee_name": "X3 Lead",
          "employee_code": "T0006",
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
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

`GET /api/v1/tasks/97fff2d6-5dac-4b4c-869a-f8f21b69106c/timeline?order=asc`

Response 200

```json
{
  "data": [
    {
      "id": "c1e52499-9c03-42f5-83df-7c8ab7c94e67",
      "type": "created",
      "event": "task_created",
      "at": "2026-12-23T09:56:04.411Z",
      "actor": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "title": "John created the task",
      "text": null,
      "data": {
        "from_status": null,
        "to_status": "Assigned"
      }
    },
    {
      "id": "0a767a4d-f927-4677-8cac-52d4cbd95e2f",
      "type": "assignment",
      "event": "assigned",
      "at": "2026-12-23T09:56:04.417Z",
      "actor": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "title": "John took the task",
      "text": null,
      "data": {
        "employee": {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
        }
      }
    },
    {
      "id": "7ee3a561-e327-45e7-938e-d5158c02e65e",
      "type": "status",
      "event": "status_changed",
      "at": "2026-12-23T09:56:04.465Z",
      "actor": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "title": "John moved the task from Assigned to In Progress",
      "text": "Progress update",
      "data": {
        "from_status": "Assigned",
        "to_status": "In_Progress"
      }
    },
    {
      "id": "3515d6d3-3255-4e04-bea8-1803039ab271",
      "type": "work_log",
      "event": "work_logged",
      "at": "2026-12-23T09:56:04.476Z",
      "actor": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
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
      "id": "84c91b23-7fb7-4e8b-bec2-6ec749551683",
      "type": "work_log",
      "event": "work_logged",
      "at": "2026-12-23T09:56:04.504Z",
      "actor": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "title": "John logged work (2.5 h)",
      "text": "Tested with 20 invoices",
      "data": {
        "work_date": "2026-12-23",
        "hours_spent": 2.5,
        "progress_percentage": 60,
        "blockers": null,
        "next_action": "Handle credit notes",
        "corrected_at": "2026-12-23T09:56:04.524Z",
        "source": "Manual"
      }
    },
    {
      "id": "b3cdf264-131a-45ab-949b-2c3bac99e203",
      "type": "dependency",
      "event": "dependency_raised",
      "at": "2026-12-23T09:56:04.588Z",
      "actor": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "title": "John asked X3 for help",
      "text": "Enable the invoice endpoint in X3\nReason: Only the X3 team has access",
      "data": {
        "dependency_id": "b3cdf264-131a-45ab-949b-2c3bac99e203",
        "team": {
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
          "team_name": "X3"
        },
        "allocated_employee": {
          "employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
        },
        "status": "Acknowledged"
      }
    },
    {
      "id": "ed7afd79-29cd-4421-ac48-e793cd5d2a4e",
      "type": "dependency",
      "event": "dependency_status_changed",
      "at": "2026-12-23T09:56:04.621Z",
      "actor": {
        "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
      },
      "title": "X3 Lead moved the X3 dependency to Acknowledged",
      "text": null,
      "data": {
        "dependency_id": "b3cdf264-131a-45ab-949b-2c3bac99e203",
        "team": {
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
          "team_name": "X3"
        },
        "allocated_employee": {
          "employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
        },
        "status": "Acknowledged",
        "from_status": "Assigned",
        "to_status": "Acknowledged"
      }
    },
    {
      "id": "d8c0721b-52ff-4d63-9d1c-efd249d52eb1",
      "type": "dependency",
      "event": "dependency_changed",
      "at": "2026-12-23T09:56:04.642Z",
      "actor": {
        "employee_id": "fca8e001-638e-4d55-9bf2-b20444d41bf1",
        "employee_name": "X3 Lead",
        "employee_code": "T0006",
        "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
      },
      "title": "X3 Lead accepted and assigned the dependency on X3",
      "text": null,
      "data": {
        "dependency_id": "b3cdf264-131a-45ab-949b-2c3bac99e203",
        "team": {
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
          "team_name": "X3"
        },
        "allocated_employee": {
          "employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
          "employee_name": "Paul",
          "employee_code": "T0008",
          "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf"
        },
        "status": "Acknowledged"
      }
    },
    {
      "id": "40c591ce-d324-48d2-afaf-4276afcfb589",
      "type": "comment",
      "event": "commented",
      "at": "2026-12-23T09:56:04.661Z",
      "actor": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "title": "John commented",
      "text": "Can you check the VAT rounding?",
      "data": {
        "parent_comment_id": null,
        "mentions": [
          {
            "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
            "employee_name": "FS Lead",
            "employee_code": "T0005",
            "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
          }
        ],
        "edited_at": null
      }
    },
    {
      "id": "7ee203f6-ce58-4efe-80bf-b20e379cf0a6",
      "type": "comment",
      "event": "replied",
      "at": "2026-12-23T09:56:04.675Z",
      "actor": {
        "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      "title": "FS Lead replied",
      "text": "Looks right to me",
      "data": {
        "parent_comment_id": "40c591ce-d324-48d2-afaf-4276afcfb589",
        "mentions": [],
        "edited_at": null
      }
    },
    {
      "id": "0eda0653-ce56-4756-8ac7-8e5de6d6e1b4",
      "at": "2026-12-23T09:56:04.885Z",
      "actor": {
        "employee_id": "0fa45642-03d3-4db3-9bae-f5612bba79bf",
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
      "id": "350377d5-ad4f-4dcc-87dc-0244e2546366",
      "type": "verification",
      "event": "sent_for_verification",
      "at": "2026-12-23T09:56:04.909Z",
      "actor": {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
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
      "verification": 1,
      "status": 1,
      "created": 1,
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
      "01fdd7cc-0842-4569-ad27-77dd902dc795"
    ],
    "viewable_team_ids": [
      "01fdd7cc-0842-4569-ad27-77dd902dc795"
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
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "employee_code": "T0007",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
    },
    "status": "Late",
    "submission": {
      "submission_id": "a721f447-7af3-4750-8ac9-e90122af403e",
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "submission_date": "2026-12-22T00:00:00.000Z",
      "completed_work": "Export mapping finished",
      "work_in_progress": null,
      "new_tasks": null,
      "blockers": null,
      "dependencies": null,
      "plan_for_tomorrow": "Test with real invoices",
      "submitted_at": "2026-12-23T09:56:04.468Z",
      "updated_at": "2026-12-23T09:56:04.469Z",
      "first_submitted_at": "2026-12-23T09:56:04.468Z"
    },
    "entries": [
      {
        "task_update_id": "3515d6d3-3255-4e04-bea8-1803039ab271",
        "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "update_text": "Mapping of invoice header and lines",
        "progress_percentage": 40,
        "hours_spent": 5,
        "update_source": "Manual",
        "created_at": "2026-12-23T09:56:04.476Z",
        "work_date": "2026-12-22T00:00:00.000Z",
        "entry_type": "WorkLog",
        "blockers": "VPN is slow",
        "next_action": "Test import",
        "submission_id": "a721f447-7af3-4750-8ac9-e90122af403e",
        "client_entry_id": null,
        "updated_at": null,
        "updated_by": null,
        "deleted_at": null,
        "deleted_by": null,
        "employee": {
          "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
          "employee_name": "John",
          "employee_code": "T0007",
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
        },
        "corrector": null,
        "task": {
          "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
          "task_number": "TSK-0000168",
          "task_title": "Coke invoice export",
          "status": "Ready_for_Testing",
          "client": {
            "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
            "client_code": "COKE",
            "client_name": "Coke"
          },
          "project": {
            "project_id": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
            "project_code": "COKE-ERP",
            "project_name": "Coke ERP"
          },
          "team": {
            "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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
      "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
      "employee_name": "FS Lead",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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
      "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
      "employee_name": "John",
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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
    "employees": [
      {
        "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
        "email": "fs.lead@tema-systems.com",
        "team": {
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
          "team_name": "Full Stack"
        },
        "status": "Pending"
      },
      {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
        "email": "john@tema-systems.com",
        "team": {
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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
        "submission_id": "a721f447-7af3-4750-8ac9-e90122af403e",
        "submission_date": "2026-12-22T00:00:00.000Z",
        "submitted_at": "2026-12-23T09:56:04.468Z",
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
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
        "next_planned_activities": "Test with real invoices\nTSK-0000168: Handle credit notes",
        "blocked_tasks": [],
        "open_tasks_outlook": [
          {
            "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
            "task_number": "TSK-0000168",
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
        "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
        "task_number": "TSK-0000168",
        "task_title": "Coke invoice export",
        "status": "Ready_for_Testing",
        "priority": "High",
        "client_name": "Coke",
        "project_name": "Coke ERP",
        "team_name": "Full Stack",
        "assigned_to": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "assignee_name": "John",
        "created_at": "2026-12-23T09:56:04.414Z",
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
        "id": "b3cdf264-131a-45ab-949b-2c3bac99e203",
        "task_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
        "description": "Enable the invoice endpoint in X3",
        "waiting_on_team": "X3",
        "waiting_on_employee": "Paul",
        "status": "Acknowledged",
        "due_date": "2026-12-26T00:00:00.000Z",
        "since": "2026-12-23T09:56:04.588Z",
        "client_id": "40d5535f-c84a-42a3-b6b1-37d497d7d6bd",
        "task_number": "TSK-0000168",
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
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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
        "on_time_percent": 0,
        "drilldown": {
          "submitted": "/submissions/status?employee_id=fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1&from=2026-12-22&to=2026-12-23&status=Submitted",
          "late": "/submissions/status?employee_id=fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1&from=2026-12-22&to=2026-12-23&status=Late",
          "missing": "/submissions/status?employee_id=fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1&from=2026-12-22&to=2026-12-23&status=InProgress%2CPending%2CMissing",
          "on_leave": "/submissions/status?employee_id=fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1&from=2026-12-22&to=2026-12-23&status=OnLeave",
          "holidays": "/submissions/status?employee_id=fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1&from=2026-12-22&to=2026-12-23&status=Holiday",
          "exempt": "/submissions/status?employee_id=fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1&from=2026-12-22&to=2026-12-23&status=Exempt"
        }
      },
      {
        "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
        "employee_name": "FS Lead",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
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
        "on_time_percent": null,
        "drilldown": {
          "submitted": "/submissions/status?employee_id=238749fa-0646-4eff-bfb1-f38ba0f944dc&from=2026-12-22&to=2026-12-23&status=Submitted",
          "late": "/submissions/status?employee_id=238749fa-0646-4eff-bfb1-f38ba0f944dc&from=2026-12-22&to=2026-12-23&status=Late",
          "missing": "/submissions/status?employee_id=238749fa-0646-4eff-bfb1-f38ba0f944dc&from=2026-12-22&to=2026-12-23&status=InProgress%2CPending%2CMissing",
          "on_leave": "/submissions/status?employee_id=238749fa-0646-4eff-bfb1-f38ba0f944dc&from=2026-12-22&to=2026-12-23&status=OnLeave",
          "holidays": "/submissions/status?employee_id=238749fa-0646-4eff-bfb1-f38ba0f944dc&from=2026-12-22&to=2026-12-23&status=Holiday",
          "exempt": "/submissions/status?employee_id=238749fa-0646-4eff-bfb1-f38ba0f944dc&from=2026-12-22&to=2026-12-23&status=Exempt"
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
        "key": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
        "label": "Coke ERP",
        "tasks": 1,
        "tasks_without_estimate": 0,
        "estimated_hours": 16,
        "actual_hours": 7.5,
        "hours_in_period": 7.5,
        "remaining_hours": 6,
        "forecast_variance_hours": -2.5,
        "drilldown": {
          "tasks": "/tasks?view=reporting&project_id=3e1807d5-b3bc-47c6-8593-5ef0a7ea223a&bucket=all",
          "tasks_without_estimate": "/tasks?view=reporting&project_id=3e1807d5-b3bc-47c6-8593-5ef0a7ea223a&bucket=all&no_estimate=true"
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
        "key": "3e1807d5-b3bc-47c6-8593-5ef0a7ea223a",
        "label": "Coke ERP",
        "created": 1,
        "completed": 0,
        "open": 1,
        "blocked": 0,
        "overdue": 1,
        "completed_on_time": 0,
        "avg_cycle_days": null,
        "drilldown": {
          "created": "/tasks?project_id=3e1807d5-b3bc-47c6-8593-5ef0a7ea223a&created_to=2026-12-23&created_from=2026-11-23",
          "completed": "/tasks?project_id=3e1807d5-b3bc-47c6-8593-5ef0a7ea223a&created_to=2026-12-23&completed_from=2026-11-23&completed_to=2026-12-23",
          "open": "/tasks?project_id=3e1807d5-b3bc-47c6-8593-5ef0a7ea223a&created_to=2026-12-23&bucket=open",
          "blocked": "/tasks?project_id=3e1807d5-b3bc-47c6-8593-5ef0a7ea223a&created_to=2026-12-23&bucket=open_blocked",
          "overdue": "/tasks?project_id=3e1807d5-b3bc-47c6-8593-5ef0a7ea223a&created_to=2026-12-23&bucket=overdue"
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

`GET /api/v1/reports/dependencies?department_id=9d9e3ec7-1a32-4e38-a730-4537d6d8a9c6&sort=open&order=desc&page=1&pageSize=20`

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
        "received": "/dependencies?scope=team&department_id=9d9e3ec7-1a32-4e38-a730-4537d6d8a9c6&created_from=2026-11-23&created_to=2026-12-23",
        "completed": "/dependencies?scope=team&department_id=9d9e3ec7-1a32-4e38-a730-4537d6d8a9c6&status=Completed&created_from=2026-11-23&created_to=2026-12-23",
        "open": "/dependencies?scope=team&department_id=9d9e3ec7-1a32-4e38-a730-4537d6d8a9c6&created_from=2026-11-23&created_to=2026-12-23&open=true",
        "blocked": "/dependencies?scope=team&department_id=9d9e3ec7-1a32-4e38-a730-4537d6d8a9c6&status=Blocked&created_from=2026-11-23&created_to=2026-12-23",
        "awaiting_allocation": "/dependencies?scope=team&department_id=9d9e3ec7-1a32-4e38-a730-4537d6d8a9c6&created_from=2026-11-23&created_to=2026-12-23&awaiting_allocation=true",
        "overdue": "/dependencies?scope=team&department_id=9d9e3ec7-1a32-4e38-a730-4537d6d8a9c6&created_from=2026-11-23&created_to=2026-12-23&overdue=true"
      }
    },
    "rows": [
      {
        "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
        "team": "X3",
        "received": 1,
        "completed": 0,
        "open": 1,
        "blocked": 0,
        "awaiting_allocation": 0,
        "overdue": 0,
        "avg_hours_to_complete": null,
        "drilldown": {
          "received": "/dependencies?scope=team&team_id=fc829fd6-c5e8-4063-b87b-fef87ca836bf&department_id=9d9e3ec7-1a32-4e38-a730-4537d6d8a9c6&created_from=2026-11-23&created_to=2026-12-23",
          "completed": "/dependencies?scope=team&team_id=fc829fd6-c5e8-4063-b87b-fef87ca836bf&department_id=9d9e3ec7-1a32-4e38-a730-4537d6d8a9c6&status=Completed&created_from=2026-11-23&created_to=2026-12-23",
          "open": "/dependencies?scope=team&team_id=fc829fd6-c5e8-4063-b87b-fef87ca836bf&department_id=9d9e3ec7-1a32-4e38-a730-4537d6d8a9c6&created_from=2026-11-23&created_to=2026-12-23&open=true",
          "blocked": "/dependencies?scope=team&team_id=fc829fd6-c5e8-4063-b87b-fef87ca836bf&department_id=9d9e3ec7-1a32-4e38-a730-4537d6d8a9c6&status=Blocked&created_from=2026-11-23&created_to=2026-12-23",
          "awaiting_allocation": "/dependencies?scope=team&team_id=fc829fd6-c5e8-4063-b87b-fef87ca836bf&department_id=9d9e3ec7-1a32-4e38-a730-4537d6d8a9c6&created_from=2026-11-23&created_to=2026-12-23&awaiting_allocation=true",
          "overdue": "/dependencies?scope=team&team_id=fc829fd6-c5e8-4063-b87b-fef87ca836bf&department_id=9d9e3ec7-1a32-4e38-a730-4537d6d8a9c6&created_from=2026-11-23&created_to=2026-12-23&overdue=true"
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
            "id": "797ece77-c5b9-4188-8c31-2b2c87474f99",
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
        "id": "d1e53e59-ee45-428e-b1b7-51fdbdae82c7",
        "name": "TSK-0000169 Update the user guide"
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
      "notification_id": "621a83dc-6abb-44c9-a4cc-ed355f905297",
      "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
      "title": "TSK-0000168 is ready for your verification",
      "message": "John: Please verify with the June invoices",
      "related_entity_type": "task",
      "related_entity_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
      "status": "Unread",
      "created_at": "2026-12-23T09:56:04.920Z",
      "read_at": null
    },
    {
      "notification_id": "f4e025e2-6fa8-4d93-a62a-595ddfb96697",
      "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
      "title": "TSK-0000168 escalated by Sam",
      "message": "\"Coke invoice export\": The client is waiting for this export",
      "related_entity_type": "task",
      "related_entity_id": "97fff2d6-5dac-4b4c-869a-f8f21b69106c",
      "status": "Unread",
      "created_at": "2026-12-23T09:56:04.884Z",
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
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
        "team_name": "Full Stack",
        "total_tasks": 1,
        "completed_tasks": 0,
        "in_progress_tasks": 0,
        "blocked_tasks": 0,
        "overdue_tasks": 1,
        "open_tasks": 1,
        "pending_verification_tasks": 1,
        "task_filter": {
          "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
        },
        "drilldown": {
          "total_tasks": "/tasks?team_id=01fdd7cc-0842-4569-ad27-77dd902dc795&bucket=all",
          "open_tasks": "/tasks?team_id=01fdd7cc-0842-4569-ad27-77dd902dc795&bucket=open",
          "completed_tasks": "/tasks?team_id=01fdd7cc-0842-4569-ad27-77dd902dc795&bucket=completed",
          "in_progress_tasks": "/tasks?team_id=01fdd7cc-0842-4569-ad27-77dd902dc795&bucket=in_progress",
          "blocked_tasks": "/tasks?team_id=01fdd7cc-0842-4569-ad27-77dd902dc795&bucket=blocked",
          "overdue_tasks": "/tasks?team_id=01fdd7cc-0842-4569-ad27-77dd902dc795&bucket=overdue",
          "pending_verification_tasks": "/tasks?team_id=01fdd7cc-0842-4569-ad27-77dd902dc795&bucket=pending_verification"
        }
      }
    ],
    "employees": [
      {
        "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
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
          "assigned_to": "238749fa-0646-4eff-bfb1-f38ba0f944dc"
        },
        "drilldown": {
          "total_tasks": "/tasks?assigned_to=238749fa-0646-4eff-bfb1-f38ba0f944dc&bucket=all",
          "open_tasks": "/tasks?assigned_to=238749fa-0646-4eff-bfb1-f38ba0f944dc&bucket=open",
          "completed_tasks": "/tasks?assigned_to=238749fa-0646-4eff-bfb1-f38ba0f944dc&bucket=completed",
          "in_progress_tasks": "/tasks?assigned_to=238749fa-0646-4eff-bfb1-f38ba0f944dc&bucket=in_progress",
          "blocked_tasks": "/tasks?assigned_to=238749fa-0646-4eff-bfb1-f38ba0f944dc&bucket=blocked",
          "overdue_tasks": "/tasks?assigned_to=238749fa-0646-4eff-bfb1-f38ba0f944dc&bucket=overdue"
        }
      },
      {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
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
          "assigned_to": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1"
        },
        "drilldown": {
          "total_tasks": "/tasks?assigned_to=fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1&bucket=all",
          "open_tasks": "/tasks?assigned_to=fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1&bucket=open",
          "completed_tasks": "/tasks?assigned_to=fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1&bucket=completed",
          "in_progress_tasks": "/tasks?assigned_to=fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1&bucket=in_progress",
          "blocked_tasks": "/tasks?assigned_to=fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1&bucket=blocked",
          "overdue_tasks": "/tasks?assigned_to=fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1&bucket=overdue"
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
        "employee_id": "238749fa-0646-4eff-bfb1-f38ba0f944dc",
        "employee_name": "FS Lead",
        "employee_code": "T0005",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      },
      {
        "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
        "employee_name": "John",
        "employee_code": "T0007",
        "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795"
      }
    ],
    "daily_submissions_today": {
      "date": "2026-12-23",
      "expected": 2,
      "submitted": 0,
      "missing": 2,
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
    "setting_id": "dede9170-4329-4cb1-a1e4-1f0c0eb6a967",
    "setting_key": "calendar.weeklyOffDays",
    "setting_value": [
      0,
      6
    ],
    "description": "Weekly non-working days (0 = Sunday … 6 = Saturday)",
    "is_secret": false,
    "updated_by": "2dd79863-bf91-4b67-a9f3-8b534029fa1d",
    "created_at": "2026-12-23T09:56:04.386Z",
    "updated_at": "2026-12-23T09:56:05.110Z"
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

`PUT /api/v1/employees/fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1/roles`

Request

```json
{
  "role_ids": [
    "f0413734-76c6-45dd-b82e-be8bacef2c04",
    "82467517-5849-4927-b714-18f0b28ef3e1"
  ],
  "primary_role_id": "f0413734-76c6-45dd-b82e-be8bacef2c04"
}
```

Response 200

```json
{
  "data": {
    "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "employee_code": "T0007",
    "employee_name": "John",
    "email": "john@tema-systems.com",
    "department_id": "6ede82a9-c8ec-4c38-a291-f48fc8b665e8",
    "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
    "reporting_manager_id": null,
    "account_status": "Active",
    "daily_reporting_required": true,
    "created_at": "2026-12-23T09:56:04.266Z",
    "department": {
      "department_id": "6ede82a9-c8ec-4c38-a291-f48fc8b665e8",
      "department_name": "Engineering"
    },
    "team": {
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
      "team_name": "Full Stack"
    },
    "reporting_manager": null,
    "employee_roles": [
      {
        "is_primary": false,
        "role": {
          "role_id": "82467517-5849-4927-b714-18f0b28ef3e1",
          "role_name": "Scrum Master"
        }
      },
      {
        "is_primary": true,
        "role": {
          "role_id": "f0413734-76c6-45dd-b82e-be8bacef2c04",
          "role_name": "Employee"
        }
      }
    ],
    "deleted_at": null,
    "teams_led": [],
    "api_role": "SCRUM_MASTER",
    "roles": [
      {
        "role_id": "f0413734-76c6-45dd-b82e-be8bacef2c04",
        "role_name": "Employee",
        "api_role": "EMPLOYEE",
        "is_primary": true
      },
      {
        "role_id": "82467517-5849-4927-b714-18f0b28ef3e1",
        "role_name": "Scrum Master",
        "api_role": "SCRUM_MASTER",
        "is_primary": false
      }
    ],
    "primary_role_id": "f0413734-76c6-45dd-b82e-be8bacef2c04",
    "daily_reporting": {
      "setting": null,
      "role_default": true,
      "source": "role"
    },
    "has_login": true,
    "last_login_at": "2026-12-23T09:56:04.392Z",
    "kept_roles": []
  }
}
```

## PATCH /employees/{id}

`PATCH /api/v1/employees/e31185df-b3ea-4d27-b360-970f6be7ac37`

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
    "employee_id": "e31185df-b3ea-4d27-b360-970f6be7ac37",
    "employee_code": "T0008",
    "employee_name": "Paul",
    "email": "paul@tema-systems.com",
    "department_id": "9d9e3ec7-1a32-4e38-a730-4537d6d8a9c6",
    "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
    "reporting_manager_id": null,
    "account_status": "Active",
    "daily_reporting_required": false,
    "created_at": "2026-12-23T09:56:04.268Z",
    "department": {
      "department_id": "9d9e3ec7-1a32-4e38-a730-4537d6d8a9c6",
      "department_name": "ERP"
    },
    "team": {
      "team_id": "fc829fd6-c5e8-4063-b87b-fef87ca836bf",
      "team_name": "X3"
    },
    "reporting_manager": null,
    "employee_roles": [
      {
        "is_primary": false,
        "role": {
          "role_id": "f0413734-76c6-45dd-b82e-be8bacef2c04",
          "role_name": "Employee"
        }
      }
    ],
    "deleted_at": null,
    "teams_led": [],
    "api_role": "EMPLOYEE",
    "roles": [
      {
        "role_id": "f0413734-76c6-45dd-b82e-be8bacef2c04",
        "role_name": "Employee",
        "api_role": "EMPLOYEE",
        "is_primary": true
      }
    ],
    "primary_role_id": "f0413734-76c6-45dd-b82e-be8bacef2c04",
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
    "employee_id": "fcbec0ad-d7f0-4096-a3fc-c405d6f5f2f1",
    "employee_code": "T0007",
    "employee_name": "John",
    "email": "john@tema-systems.com",
    "department_id": "6ede82a9-c8ec-4c38-a291-f48fc8b665e8",
    "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
    "reporting_manager_id": null,
    "account_status": "Active",
    "daily_reporting_required": null,
    "created_at": "2026-12-23T09:56:04.266Z",
    "department": {
      "department_id": "6ede82a9-c8ec-4c38-a291-f48fc8b665e8",
      "department_name": "Engineering"
    },
    "team": {
      "team_id": "01fdd7cc-0842-4569-ad27-77dd902dc795",
      "team_name": "Full Stack"
    },
    "reporting_manager": null,
    "employee_roles": [
      {
        "is_primary": false,
        "role": {
          "role_id": "82467517-5849-4927-b714-18f0b28ef3e1",
          "role_name": "Scrum Master"
        }
      },
      {
        "is_primary": true,
        "role": {
          "role_id": "f0413734-76c6-45dd-b82e-be8bacef2c04",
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
      "role_id": "f0413734-76c6-45dd-b82e-be8bacef2c04",
      "role_name": "Employee",
      "api_role": "EMPLOYEE",
      "is_primary": true
    },
    {
      "role_id": "82467517-5849-4927-b714-18f0b28ef3e1",
      "role_name": "Scrum Master",
      "api_role": "SCRUM_MASTER",
      "is_primary": false
    }
  ],
  "primary_role_id": "f0413734-76c6-45dd-b82e-be8bacef2c04",
  "scrum_team_ids": [],
  "viewable_team_ids": [],
  "task_create_team_ids": [
    "01fdd7cc-0842-4569-ad27-77dd902dc795"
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
