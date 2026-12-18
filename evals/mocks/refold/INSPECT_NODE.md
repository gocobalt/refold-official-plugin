---
expect:
  node_id: string
---
{"success": true, "node_id": "{{input.node_id}}", "input": {"summary": "Deal won: Acme", "project": "OPS"}, "output": null, "error": "400 Bad Request: field 'priority' is required", "request": {"method": "POST", "url": "/rest/api/3/issue"}}
