# Connecting incident response to a learning loop

[Interactive case](https://mfuller333.github.io/SaturdayExport/) · [Lab guide](https://github.com/mfuller333/SaturdayExport#readme)

The sample prints JSON locally. It contains **no live integration**, credentials, outbound webhooks or right to send notifications. After [local SQL Server 2025 setup](README.md#keep-the-evidence-on-your-own-computer), run these from the source folder.

```powershell
dotnet bin/Release/net10.0/SaturdayExport.dll preview saturday
dotnet bin/Release/net10.0/SaturdayExport.dll preview today
```

## From an alert to evidence

1. A trusted service receives a signed event or reads an authorized incident. Store the event ID once. Resolve tenant, server, job and immutable execution ID from approved configuration. Normalize the interval to UTC and retain the displayed zone. Capture the original event time even when processing a retry.
2. Read job steps, comparable successful runs, session chains and plans for that execution only. The sample substitutes two fixed fixtures. A real collector must distinguish permission denied, no capture, no activity and partial coverage. Record source and capture time for every claim.
3. Search only approved memories the caller can read. Check tenant and server membership **before** ranking. A similar incident on another host can suggest a check but can never grant access to it.
4. Provide the packet to the agent. Its proposed explanation can go into a draft. A policy service independently decides whether a ticket or page is appropriate. Never let a generated answer select a destination or run SQL.

## Jira Cloud adapter

Use a backend integration identity with only the required project permissions. Keep secrets outside the browser, model input and repository. Fetch project metadata to map issue type and required custom fields. The sample uses a fictional LAB project.

* Store a unique mapping from tenant, rule and execution ID to the Jira issue ID and key. Reserve the key before a network write. Reconcile ambiguous timeouts before retrying creation.
* For a new incident, send the preview's `jira` object to [create issue](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/#api-rest-api-3-issue-post) using `POST /rest/api/3/issue`. The description uses Atlassian Document Format.
* For an existing issue, post a new evidence delta to [issue comments](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-comments/) with `POST /rest/api/3/issue/{issueIdOrKey}/comment`. Wrap the document in a `body` field. Include the run identifier, actual vs baseline, evidence references, uncertainty and validation of any fix.
* Read the result back. Use workflow transitions only after verification. A closed issue alone is insufficient to approve a finding.

## PagerDuty adapter

A slow but completed export can warrant a Jira follow-up without interrupting anyone. Page only if the service's incident policy requires it. The sample shows the shapes of both events for discussion.

* Map the affected service to a routing key in a secret store. Append it at send time on the server. Use [Events API v2](https://developer.pagerduty.com/docs/events-api-v2/trigger-events/) and `POST https://events.pagerduty.com/v2/enqueue`. The preview intentionally omits the key.
* Choose one stable `dedup_key` for the incident lifecycle, with a distinct key for a new occurrence. Send a trigger once. Keep the same integration and key for resolution. Record delivery attempts in an outbox with a unique incident and transition ID.
* Only resolve when a trusted check verifies the same incident recovered. Acknowledgement, an unrelated successful job or a missing sample cannot close it. Validate [webhook](https://support.pagerduty.com/main/docs/webhooks) signatures, reject replays and reconcile delivery state. Back off on throttling and transient failures.

## What gets learned

A reviewer compares the ticket narrative with the actual run, identifies false leads, and confirms the outcome. Save a short, sanitized observation, permitted check names, scope, evidence reference and a new revision. Avoid raw conversations, private names, SQL literals, credentials, host addresses and incident payloads in embeddings. Keep exact IDs in authorized metadata. On correction, re-embed the new reviewed revision and exclude older ones from search. Implement withdrawal, deletion and retention policies before using real incidents.

For this case the useful lesson is to compare load completion with statistics maintenance and check the export session's own waits. The incorrect lesson would be to assume every slow export needs statistics maintenance. Today's blocking case is the regression test for that mistake.
