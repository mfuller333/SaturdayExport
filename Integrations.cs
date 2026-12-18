// Preview only. No credentials, network requests, ticket creation or incident notifications.
static class Integrations
{
    public static object Preview(Packet packet)
    {
        var incident = $"training:daily-export:{packet.Scenario}:run-01";
        var citations = string.Join(", ", packet.Memories.Select(h => $"{h.Lesson.Id} v{h.Lesson.Revision}"));
        var description = $"{packet.Finding} Open question: {packet.Unknown} References: {citations}";
        return new {
            dryRun = true,
            jira = new { fields = new {
                project = new { key = "LAB" }, issuetype = new { name = "Task" },
                summary = $"Morning export investigation ({packet.Scenario})",
                description = new { type="doc", version=1, content=new[] {
                    new { type="paragraph", content=new[] { new { type="text", text=description } } }
                } }
            } },
            pagerDuty = new {
                event_action="trigger", dedup_key=incident,
                payload=new { summary=packet.Finding, source="export-lab", severity="warning",
                    custom_details=new { evidence=packet.Evidence, citations } }
            },
            resolveOnlyAfterVerification = new { event_action="resolve", dedup_key=incident }
        };
    }
}
